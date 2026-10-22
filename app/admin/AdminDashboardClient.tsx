"use client";

import { useState, useTransition, useMemo, useRef } from "react";
import Link from "next/link";
import type { AdminSlotItem } from "@/lib/db-schedule";
import { getBuildingSlotsForDate, getSlotsInInterval } from "@/lib/schedule-intervals";
import { parseScheduleText, convertPlansToAppointments, type ProposedAppointment } from "@/lib/schedule-parser";
import {
  fetchAdminDay,
  createScheduleAction,
  deleteAppointmentAction,
  deleteMultipleAppointmentsAction,
  updateAppointmentAction,
  deleteAllSlotsForDateAction,
  batchApplyAppointmentsAction,
  logoutAction,
  askAdminChatAction,
} from "./schedule-actions";
import { sucesso, erro, confirmarExclusao } from "@/lib/alerts";
import type { SuggestionItem } from "@/lib/db-suggestions";
import {
  fetchAdminSuggestionsAction,
  deleteAdminSuggestionAction,
} from "@/app/actions/suggestion-actions";

function formatSuggestionDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoString;
  }
}

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const POPULAR_SERVICES = [
  "Extensão Fox",
  "Volume Russo",
  "Volume Egípcio",
  "Volume Brasileiro",
  "Volume Light",
  "Efeito Rímel",
  "Design com Henna",
  "Design de Sobrancelhas",
  "Limpeza de Pele",
];

// Grade de 30 em 30 minutos (07:00 às 22:00)
const ALL_START_TIMES = [
  "07:00", "07:30", "08:00", "08:30", "09:00", "09:30",
  "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30",
  "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"
];

const ALL_END_TIMES = [
  "07:30", "08:00", "08:30", "09:00", "09:30",
  "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30",
  "19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00"
];

// Flag única para ligar/desligar o chat inteligente no painel
const CHAT_IA_ATIVO = false;

function formatPhoneBR(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export interface GroupedSlotCard {
  id: string;
  timeSlots: string[];
  startTime: string;
  endTime: string;
  durationText: string;
  status: "available" | "booked" | "blocked";
  clientName?: string;
  clientPhone?: string;
  serviceName?: string;
  notes?: string;
  isCustom?: boolean;
  rawSlots: AdminSlotItem[];
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(totalMins: number): string {
  const h = String(Math.floor(totalMins / 60)).padStart(2, "0");
  const min = String(totalMins % 60).padStart(2, "0");
  return `${h}:${min}`;
}

// Converte os atendimentos em cards com horários e duração formatada
export function groupContiguousSlots(slots: AdminSlotItem[]): GroupedSlotCard[] {
  if (!slots || slots.length === 0) return [];

  const sorted = [...slots].sort((a, b) =>
    (a.startTime || a.timeSlot).localeCompare(b.startTime || b.timeSlot)
  );
  const groups: GroupedSlotCard[] = [];

  for (const slot of sorted) {
    const prevGroup = groups[groups.length - 1];

    // Se porventura houver múltiplos registros com o mesmo ID
    if (prevGroup && slot.id && prevGroup.id === slot.id) {
      prevGroup.timeSlots.push(slot.timeSlot);
      prevGroup.rawSlots.push(slot);
      if (slot.endTime) {
        prevGroup.endTime = slot.endTime;
      }
      const durMins = Math.max(30, timeToMinutes(prevGroup.endTime) - timeToMinutes(prevGroup.startTime));
      const durHours = Math.floor(durMins / 60);
      const remMins = durMins % 60;
      prevGroup.durationText =
        durHours > 0 ? `${durHours}h${remMins > 0 ? remMins + "min" : ""}` : `${remMins} min`;
    } else {
      const startTime = slot.startTime || slot.timeSlot;
      const endTime = slot.endTime || minutesToTime(timeToMinutes(slot.timeSlot) + 30);

      const durMins = Math.max(30, timeToMinutes(endTime) - timeToMinutes(startTime));
      const durHours = Math.floor(durMins / 60);
      const remMins = durMins % 60;
      const durationText =
        durHours > 0 ? `${durHours}h${remMins > 0 ? remMins + "min" : ""}` : `${remMins} min`;

      groups.push({
        id: slot.id || `${slot.date}_${startTime}`,
        timeSlots: [slot.timeSlot],
        startTime,
        endTime,
        durationText,
        status: slot.status,
        clientName: slot.clientName,
        clientPhone: slot.clientPhone,
        serviceName: slot.serviceName,
        isCustom: slot.isCustom,
        rawSlots: [slot],
      });
    }
  }

  return groups;
}

function formatDisplayDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function AdminDashboardClient({
  initialDate,
  initialSlots,
  initialIsOpen,
  initialSuggestions = [],
}: {
  initialDate: string;
  initialSlots: AdminSlotItem[];
  initialIsOpen: boolean;
  initialSuggestions?: SuggestionItem[];
}) {
  const [activeTab, setActiveTab] = useState<"agenda" | "suggestions">("agenda");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>(initialSuggestions);
  const [isRefreshingSuggestions, setIsRefreshingSuggestions] = useState<boolean>(false);

  const handleRefreshSuggestions = async () => {
    setIsRefreshingSuggestions(true);
    try {
      const data = await fetchAdminSuggestionsAction();
      setSuggestions(data);
      sucesso("Lista de sugestões atualizada.");
    } catch {
      erro("Não foi possível atualizar as sugestões.");
    } finally {
      setIsRefreshingSuggestions(false);
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
    const confirm = await confirmarExclusao(
      "Excluir sugestão?",
      "Essa opinião será removida permanentemente do painel."
    );
    if (!confirm) return;

    const res = await deleteAdminSuggestionAction(id);
    if (res.success) {
      setSuggestions((prev) => prev.filter((s) => s.id !== id));
      sucesso("Sugestão excluída com sucesso.");
    } else {
      erro("Erro ao excluir", res.error || "Tente novamente mais tarde.");
    }
  };

  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [slots, setSlots] = useState<AdminSlotItem[]>(initialSlots);
  const [isOpen, setIsOpen] = useState<boolean>(initialIsOpen);
  const [isPending, startTransition] = useTransition();

  // Seleção múltipla de horários para exclusão em lote
  const [selectedSlotTimes, setSelectedSlotTimes] = useState<string[]>([]);

  // Formulário de Adicionar Atendimento (Novo modelo start_time / end_time)
  const [newClientName, setNewClientName] = useState<string>("");
  const [newServiceName, setNewServiceName] = useState<string>("");
  const [newDate, setNewDate] = useState<string>(initialDate);
  const [newStartTime, setNewStartTime] = useState<string>("");
  const [newEndTime, setNewEndTime] = useState<string>("");
  const [newStatus, setNewStatus] = useState<"booked" | "blocked">("booked");
  const [newClientPhone, setNewClientPhone] = useState<string>("");

  // Validações e animação shake nos campos obrigatórios
  const [formErrors, setFormErrors] = useState<{
    clientName?: boolean;
    serviceName?: boolean;
    date?: boolean;
    startTime?: boolean;
    endTime?: boolean;
    status?: boolean;
  }>({});
  const [shakingFields, setShakingFields] = useState<{
    clientName?: boolean;
    serviceName?: boolean;
    date?: boolean;
    startTime?: boolean;
    endTime?: boolean;
    status?: boolean;
  }>({});

  // Refs para direcionar o foco no primeiro campo com erro
  const clientNameInputRef = useRef<HTMLInputElement>(null);
  const serviceNameSelectRef = useRef<HTMLSelectElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const startTimeSelectRef = useRef<HTMLSelectElement>(null);
  const endTimeSelectRef = useRef<HTMLSelectElement>(null);
  const statusSelectRef = useRef<HTMLSelectElement>(null);

  // Chat Assistente Inteligente (JÁ ABERTO NA TELA)
  const [chatInput, setChatInput] = useState<string>("");
  const [proposedAppointments, setProposedAppointments] = useState<ProposedAppointment[] | null>(null);
  const [chatTextResponse, setChatTextResponse] = useState<string | null>(null);
  const [isChatAiLoading, setIsChatAiLoading] = useState<boolean>(false);

  // Modal para editar detalhes de agendamento de cliente
  const [editingSlot, setEditingSlot] = useState<AdminSlotItem | null>(null);

  // Navegação de mês
  const [currentYear, setCurrentYear] = useState<number>(() => Number(initialDate.split("-")[0]));
  const [currentMonth, setCurrentMonth] = useState<number>(() => Number(initialDate.split("-")[1]) - 1);

  // Agrupamento dos slots consecutivos do mesmo atendimento/cliente em um único card amigável
  const groupedSlotCards = useMemo(() => groupContiguousSlots(slots), [slots]);

  // Dropdown "Termina" filtra apenas horários posteriores ao selecionado em "Começa"
  const availableEndTimes = useMemo(() => {
    if (!newStartTime) return ALL_END_TIMES;
    return ALL_END_TIMES.filter((t) => t > newStartTime);
  }, [newStartTime]);

  const handleStartTimeChange = (val: string) => {
    setNewStartTime(val);
    setFormErrors((prev) => ({ ...prev, startTime: false }));
    // Se "Começa" for igual ou posterior ao "Termina" já escolhido, limpar o "Termina"
    if (newEndTime && val >= newEndTime) {
      setNewEndTime("");
    }
  };

  const handleEndTimeChange = (val: string) => {
    setNewEndTime(val);
    setFormErrors((prev) => ({ ...prev, endTime: false }));
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setNewDate(dateStr);
    setFormErrors((prev) => ({ ...prev, date: false }));
    setEditingSlot(null);
    setSelectedSlotTimes([]);

    startTransition(async () => {
      const res = await fetchAdminDay(dateStr);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
    });
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Alternância rápida de status / liberação de atendimento
  const handleToggleGroup = async (group: GroupedSlotCard) => {
    if (group.status === "booked") {
      const ok = await confirmarExclusao(
        "Liberar vaga?",
        `Deseja liberar a vaga de ${group.clientName || "Cliente"} (${group.startTime} às ${group.endTime})?`,
        "single"
      );
      if (!ok) return;

      startTransition(async () => {
        const res = await deleteAppointmentAction(group.id);
        if (!res.success) {
          await erro("Erro ao liberar vaga", res.error || undefined);
          return;
        }
        const updatedDay = await fetchAdminDay(selectedDate);
        setSlots(updatedDay.slots);
        setIsOpen(updatedDay.isOpen);
        setSelectedSlotTimes((prev) => prev.filter((t) => !group.timeSlots.includes(t)));
        sucesso("Vaga liberada com sucesso!");
      });
    } else {
      // Se estava bloqueado, marcar como ocupado
      startTransition(async () => {
        const res = await updateAppointmentAction({
          id: group.id,
          clientName: group.clientName || "Cliente",
          serviceName: group.serviceName || "Atendimento",
          status: "booked",
          clientPhone: group.clientPhone || undefined,
        });
        if (!res.success) {
          await erro("Erro ao atualizar atendimento", res.error || undefined);
          return;
        }
        const updatedDay = await fetchAdminDay(selectedDate);
        setSlots(updatedDay.slots);
        setIsOpen(updatedDay.isOpen);
        sucesso("Horário marcado como ocupado!");
      });
    }
  };

  const handleQuickToggle = (slot: AdminSlotItem) => {
    const targetGroup = groupedSlotCards.find((g) => g.timeSlots.includes(slot.timeSlot));
    if (targetGroup) {
      handleToggleGroup(targetGroup);
    }
  };

  // Adicionar Atendimento (Validação completa, shake nos obrigatórios e foco no primeiro campo)
  const handleCreateAppointment = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const errors: typeof formErrors = {};
    if (!newClientName.trim()) errors.clientName = true;
    if (!newServiceName.trim()) errors.serviceName = true;
    if (!newDate.trim()) errors.date = true;
    if (!newStartTime.trim()) errors.startTime = true;
    if (!newEndTime.trim()) errors.endTime = true;
    if (!newStatus) errors.status = true;

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setShakingFields(errors);
      setTimeout(() => setShakingFields({}), 450);

      // Foco imediato no primeiro campo com erro
      if (errors.clientName) {
        clientNameInputRef.current?.focus();
      } else if (errors.serviceName) {
        serviceNameSelectRef.current?.focus();
      } else if (errors.date) {
        dateInputRef.current?.focus();
      } else if (errors.startTime) {
        startTimeSelectRef.current?.focus();
      } else if (errors.endTime) {
        endTimeSelectRef.current?.focus();
      } else if (errors.status) {
        statusSelectRef.current?.focus();
      }
      return;
    }

    startTransition(async () => {
      const res = await createScheduleAction({
        clientName: newClientName.trim(),
        serviceName: newServiceName.trim(),
        date: newDate.trim(),
        startTime: newStartTime.trim(),
        endTime: newEndTime.trim(),
        status: newStatus,
        clientPhone: newClientPhone.trim() || undefined,
      });

      if (!res.success) {
        await erro("Erro ao adicionar atendimento", res.error || undefined);
        return;
      }

      // Limpar campos
      const addedClient = newClientName.trim();
      setNewClientName("");
      setNewStartTime("");
      setNewEndTime("");
      setNewClientPhone("");
      setFormErrors({});

      const updatedDay = await fetchAdminDay(newDate);
      setSlots(updatedDay.slots);
      setIsOpen(updatedDay.isOpen);
      sucesso(`Atendimento de ${addedClient} adicionado com sucesso!`);
    });
  };

  // Remover atendimento completo
  const handleDeleteGroup = async (group: GroupedSlotCard) => {
    const label = `o atendimento de ${group.clientName || "Cliente"} (${group.startTime} às ${group.endTime})`;

    const ok = await confirmarExclusao("Remover atendimento?", `Deseja remover ${label}?`, "single");
    if (!ok) return;

    startTransition(async () => {
      const res = await deleteAppointmentAction(group.id);
      if (!res.success) {
        await erro("Erro ao excluir atendimento", res.error || undefined);
        return;
      }
      const updatedDay = await fetchAdminDay(selectedDate);
      setSlots(updatedDay.slots);
      setIsOpen(updatedDay.isOpen);
      setSelectedSlotTimes((prev) => prev.filter((id) => id !== group.id));
      sucesso(`${label} removido com sucesso!`);
    });
  };

  // Remover Horário Individual
  const handleDeleteSlot = (timeSlot: string) => {
    const targetGroup = groupedSlotCards.find((g) => g.id === timeSlot || g.timeSlots.includes(timeSlot));
    if (targetGroup) {
      handleDeleteGroup(targetGroup);
    }
  };

  // Seleção e Exclusão em Massa por ID de Atendimento
  const handleToggleSelectAll = () => {
    if (selectedSlotTimes.length === slots.length) {
      setSelectedSlotTimes([]);
    } else {
      setSelectedSlotTimes(slots.map((s) => s.id || s.timeSlot));
    }
  };

  const handleToggleSelectGroup = (group: GroupedSlotCard) => {
    const isSelected = selectedSlotTimes.includes(group.id);
    if (isSelected) {
      setSelectedSlotTimes((prev) => prev.filter((id) => id !== group.id));
    } else {
      setSelectedSlotTimes((prev) => [...prev, group.id]);
    }
  };

  const handleToggleSelectSlot = (id: string) => {
    setSelectedSlotTimes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleDeleteSelectedSlots = async () => {
    if (selectedSlotTimes.length === 0) return;
    const count = selectedSlotTimes.length;
    const ok = await confirmarExclusao(
      "Excluir selecionados?",
      `Deseja excluir os ${count} atendimentos selecionados deste dia?`,
      "bulk"
    );
    if (!ok) return;

    startTransition(async () => {
      const res = await deleteMultipleAppointmentsAction(selectedSlotTimes);
      if (!res.success) {
        await erro("Erro ao excluir atendimentos selecionados", res.error || undefined);
        return;
      }
      const updatedDay = await fetchAdminDay(selectedDate);
      setSlots(updatedDay.slots);
      setIsOpen(updatedDay.isOpen);
      setSelectedSlotTimes([]);
      sucesso(`${count} ${count === 1 ? "atendimento excluído" : "atendimentos excluídos"} com sucesso!`);
    });
  };

  const handleDeleteAllSlotsForDay = async () => {
    if (slots.length === 0) return;
    const count = slots.length;
    const ok = await confirmarExclusao(
      "Excluir todos os atendimentos?",
      `Tem certeza que deseja excluir TODOS os ${count} atendimentos cadastrados para ${formatDisplayDate(selectedDate)}?`,
      "bulk"
    );
    if (!ok) return;

    startTransition(async () => {
      await deleteAllSlotsForDateAction(selectedDate);
      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setSelectedSlotTimes([]);
      sucesso("Todos os atendimentos deste dia foram excluídos!");
    });
  };

  // Salvar detalhes do modal de agendamento (aplica ao atendimento)
  const handleSaveEdit = async () => {
    if (!editingSlot) return;

    const targetSlot = { ...editingSlot };
    const targetGroup = groupedSlotCards.find((g) => g.timeSlots.includes(targetSlot.timeSlot));
    const targetId = targetSlot.id || targetGroup?.id;

    if (!targetId) {
      await erro("Agendamento não identificado", "Não foi possível identificar o agendamento a ser atualizado.");
      return;
    }

    const clientName = targetSlot.clientName?.trim() || "Cliente";
    const serviceName = targetSlot.serviceName?.trim() || "Atendimento";
    const status = targetSlot.status === "blocked" ? "blocked" : "booked";
    const clientPhone = targetSlot.clientPhone?.trim() || undefined;

    startTransition(async () => {
      const res = await updateAppointmentAction({
        id: targetId,
        clientName,
        serviceName,
        status,
        clientPhone,
      });

      if (!res.success) {
        await erro("Erro ao salvar alterações no atendimento", res.error || undefined);
        return;
      }

      setEditingSlot(null);
      const updatedDay = await fetchAdminDay(selectedDate);
      setSlots(updatedDay.slots);
      setIsOpen(updatedDay.isOpen);
      sucesso("Dados do atendimento salvos com sucesso!");
    });
  };

  // Parser do Chat Inteligente com Fallback para Gemini
  const handleProcessChat = async () => {
    if (!chatInput.trim() || isChatAiLoading) return;

    // 1. Tenta primeiro o parser regex local (instantâneo, sem cota de API)
    const localPlans = parseScheduleText(chatInput);
    if (localPlans.length > 0) {
      const converted = convertPlansToAppointments(localPlans);
      setProposedAppointments(converted);
      setChatTextResponse(null);
      return;
    }

    // 2. Se o parser local não encontrou horários, envia para a IA
    setIsChatAiLoading(true);
    setChatTextResponse(null);

    try {
      const res = await askAdminChatAction(chatInput);
      if (!res.success) {
        await erro("Não foi possível processar", res.error);
        return;
      }

      if (res.type === "plan") {
        if (!res.appointments || res.appointments.length === 0) {
          await erro(
            "Nenhum atendimento identificado",
            "O assistente não conseguiu identificar dados de atendimento válidos no texto informado."
          );
          return;
        }
        setProposedAppointments(res.appointments);
        setChatTextResponse(null);
      } else if (res.type === "answer") {
        setChatTextResponse(res.text);
        setProposedAppointments(null);
      }
    } catch (err) {
      console.error("Erro no chat com IA:", err);
      await erro(
        "Erro de comunicação",
        "Ocorreu uma falha ao consultar o assistente de IA. Tente novamente."
      );
    } finally {
      setIsChatAiLoading(false);
    }
  };

  // Aplicar Horários do Chat no Banco
  const handleConfirmChatPlans = () => {
    if (!proposedAppointments || proposedAppointments.length === 0) return;

    startTransition(async () => {
      const res = await batchApplyAppointmentsAction(proposedAppointments);
      if (!res.success) {
        await erro("Atenção ao salvar agendamentos", res.error);
        return;
      }

      setProposedAppointments(null);
      setChatInput("");
      const updatedDay = await fetchAdminDay(selectedDate);
      setSlots(updatedDay.slots);
      setIsOpen(updatedDay.isOpen);
      sucesso(`Perfeito! ${res.count} ${res.count === 1 ? "atendimento organizado" : "atendimentos organizados"} e salvos com sucesso!`);
    });
  };

  // Gerar calendário
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const calendarDays: Array<{ dateStr: string; dayNumber: number; isCurrentMonth: boolean; isSunday: boolean }> = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push({ dateStr: `empty-${i}`, dayNumber: 0, isCurrentMonth: false, isSunday: false });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const isSunday = new Date(currentYear, currentMonth, day).getDay() === 0;
    calendarDays.push({ dateStr: dStr, dayNumber: day, isCurrentMonth: true, isSunday });
  }

  const bookedCount = slots.filter((s) => s.status === "booked").length;

  const busySlotsSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of slots) {
      if (s.startTime && s.endTime) {
        for (const t of getSlotsInInterval(s.startTime, s.endTime)) {
          set.add(t);
        }
      } else if (s.timeSlot) {
        set.add(s.timeSlot);
      }
    }
    return set;
  }, [slots]);

  const availableCount = useMemo(() => {
    if (!isOpen) return 0;
    const { slots: buildingSlots } = getBuildingSlotsForDate(selectedDate);
    return buildingSlots.filter((t) => !busySlotsSet.has(t)).length;
  }, [isOpen, selectedDate, busySlotsSet]);

  return (
    <div className="min-h-screen bg-[#FDF9FA] pb-16">
      
      {/* Topo do Painel */}
      <header className="border-b border-[#F1D6DC] bg-white shadow-xs sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#C05C74] text-white font-serif font-bold">
              A
            </div>
            <div>
              <h1 className="font-serif text-lg text-[#241A16] leading-tight">Aura Studio</h1>
              <span className="text-xs text-[#8C6E78]">Painel de Gestão de Horários</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/horarios"
              target="_blank"
              className="rounded-full border border-[#F1D6DC] bg-[#FAF0F3] px-4 py-2 text-xs font-medium text-[#A8445B] transition-colors hover:bg-[#F9E4E8]"
            >
              👁️ Ver Site Público
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-full border border-[#F1D6DC] bg-white px-4 py-2 text-xs font-medium text-[#241A16] transition-colors hover:border-[#C05C74] hover:text-[#C05C74]"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">

        {/* Navegação entre Abas */}
        <div className="flex items-center gap-3 border-b border-[#F1D6DC] pb-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("agenda")}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium transition-all ${
              activeTab === "agenda"
                ? "bg-[#C05C74] text-white shadow-sm"
                : "bg-white text-[#73565F] border border-[#F1D6DC] hover:border-[#C05C74] hover:text-[#C05C74]"
            }`}
          >
            <span>📅</span>
            <span>Agenda & Atendimentos</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("suggestions")}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium transition-all ${
              activeTab === "suggestions"
                ? "bg-[#C05C74] text-white shadow-sm"
                : "bg-white text-[#73565F] border border-[#F1D6DC] hover:border-[#C05C74] hover:text-[#C05C74]"
            }`}
          >
            <span>💡</span>
            <span>Opiniões & Sugestões</span>
            {suggestions.length > 0 && (
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                  activeTab === "suggestions"
                    ? "bg-white text-[#C05C74]"
                    : "bg-[#FAF0F3] text-[#C05C74]"
                }`}
              >
                {suggestions.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "agenda" ? (
          <>
            {/* ========================================================================= */}
            {/* 🤖 CHAT ASSISTENTE DE HORÁRIOS (CONTROLADO PELA FLAG CHAT_IA_ATIVO) */}
            {/* ========================================================================= */}
        {CHAT_IA_ATIVO && (
          <section className="mb-8 rounded-3xl border border-[#F1D6DC] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#F9E4E8] text-lg">
                💬
              </span>
              <div>
                <h2 className="font-serif text-lg font-medium text-[#241A16]">
                  Descarregar Horários da Semana (Chat Inteligente)
                </h2>
                <p className="text-xs text-[#8C6E78]">
                  Escreva seus horários do jeito que você fala. O assistente organiza tudo e coloca na sua agenda!
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col md:flex-row gap-3">
              <textarea
                rows={2}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Exemplo: 'quantos atendimentos tenho semana que vem?' ou 'Segunda tenho às 7h e 8h30. Terça 14h Carol volume russo'"
                className="flex-1 resize-none rounded-2xl border border-[#F1D6DC] bg-[#FDF9FA] p-3 text-sm text-[#241A16] outline-none placeholder:text-[#C4A6AF] focus:border-[#C05C74] focus:bg-white transition-colors"
              />
              <button
                type="button"
                disabled={!chatInput.trim() || isChatAiLoading}
                onClick={handleProcessChat}
                className="self-end md:self-stretch flex items-center justify-center gap-2 rounded-2xl bg-[#C05C74] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[#A8445B] disabled:bg-[#E5BAC5]"
              >
                {isChatAiLoading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Processando...</span>
                  </>
                ) : (
                  <span>Enviar / Organizar ⚡</span>
                )}
              </button>
            </div>

            {/* Resposta em Texto da IA (Perguntas ou Avisos) */}
            {chatTextResponse && (
              <div className="mt-4 rounded-2xl border border-[#C05C74]/30 bg-[#FDF9FA] p-4 shadow-xs animate-fadeIn">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-lg bg-[#F9E4E8] text-xs">
                      💡
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#A8445B]">
                      Resposta do Assistente:
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChatTextResponse(null)}
                    className="text-xs text-[#8C6E78] hover:text-[#241A16] font-medium"
                  >
                    Fechar ✕
                  </button>
                </div>
                <div className="mt-2.5 text-sm text-[#241A16] leading-relaxed whitespace-pre-line">
                  {chatTextResponse}
                </div>
              </div>
            )}

            {/* Resultado Interpretado do Chat (Prévia de Atendimentos) */}
            {proposedAppointments && proposedAppointments.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#C05C74]/30 bg-[#FAF0F3] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A8445B]">
                    ✓ Atendimentos Identificados pelo Assistente:
                  </span>
                  <button
                    type="button"
                    onClick={() => setProposedAppointments(null)}
                    className="text-xs text-[#8C6E78] hover:text-[#241A16]"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {proposedAppointments.map((app, idx) => (
                    <div
                      key={`${app.date}-${app.startTime}-${idx}`}
                      className="rounded-xl bg-white p-3.5 border border-[#F1D6DC] shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 pb-2">
                          <p className="font-serif text-xs capitalize text-[#241A16] font-medium">
                            {app.dayLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setProposedAppointments((prev) => {
                                if (!prev) return null;
                                const filtered = prev.filter((_, i) => i !== idx);
                                return filtered.length > 0 ? filtered : null;
                              });
                            }}
                            title="Remover este atendimento da prévia"
                            className="text-xs text-red-500 hover:text-red-700 font-bold px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors"
                          >
                            ✕
                          </button>
                        </div>

                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-sm font-bold text-[#241A16]">
                              {app.startTime} às {app.endTime}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider ${
                                app.status === "booked"
                                  ? "bg-[#C05C74] text-white"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {app.status === "booked" ? "Agendamento" : "Bloqueio"}
                            </span>
                          </div>

                          <div className="pt-1">
                            <p className="text-xs font-semibold text-[#241A16] flex items-center gap-1.5">
                              <span className="text-[#A8445B]">👤</span> {app.clientName}
                            </p>
                            <p className="text-xs text-[#73565F] flex items-center gap-1.5 mt-0.5">
                              <span className="text-[#A8445B]">✨</span> {app.serviceName}
                            </p>
                          </div>

                          {app.notes && (
                            <p className="mt-1 text-[0.7rem] text-[#8C6E78] italic">
                              📝 {app.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfirmChatPlans}
                    className="rounded-full bg-emerald-700 px-6 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-emerald-800 transition-colors"
                  >
                    ✓ Confirmar e Aplicar na Agenda Pública
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Resumo do Dia */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-[#F1D6DC] bg-white p-5 shadow-xs">
            <span className="text-xs text-[#8C6E78] uppercase tracking-wider font-semibold">Data Selecionada</span>
            <p className="mt-1 font-serif text-xl capitalize text-[#241A16]">{formatDisplayDate(selectedDate)}</p>
          </div>
          <div className="rounded-3xl border border-[#F1D6DC] bg-white p-5 shadow-xs">
            <span className="text-xs text-[#8C6E78] uppercase tracking-wider font-semibold">Atendimentos Agendados</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#C05C74]">
              {bookedCount} {bookedCount === 1 ? "atendimento agendado" : "atendimentos agendados"}
            </p>
          </div>
          <div className="rounded-3xl border border-[#F1D6DC] bg-white p-5 shadow-xs">
            <span className="text-xs text-[#8C6E78] uppercase tracking-wider font-semibold">Total de feedback</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#8C6E78]">
              —
            </p>
          </div>
        </div>

        {/* Grid: Calendário e Slots */}
        <div className="grid gap-8 lg:grid-cols-12">

          {/* Calendário (com self-start para manter altura natural) */}
          <div className="rounded-3xl border border-[#F1D6DC] bg-white p-6 shadow-xs lg:col-span-5 self-start">
            <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 pb-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#241A16]">
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </h2>
                <p className="text-xs text-[#8C6E78]">Clique em um dia para gerenciar</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#F1D6DC] text-[#241A16] hover:bg-[#F9E4E8]"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#F1D6DC] text-[#241A16] hover:bg-[#F9E4E8]"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-2 text-center">
              {WEEKDAYS.map((w, idx) => (
                <span key={w} className={`text-xs font-semibold ${idx === 0 ? "text-[#C05C74]/60" : "text-[#8C6E78]"}`}>
                  {w}
                </span>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-7 gap-2">
              {calendarDays.map((item, idx) => {
                if (!item.isCurrentMonth) {
                  return <div key={`empty-${idx}`} className="h-10" />;
                }

                const isSelected = item.dateStr === selectedDate;
                return (
                  <button
                    key={item.dateStr}
                    type="button"
                    onClick={() => handleSelectDate(item.dateStr)}
                    className={`flex h-10 flex-col items-center justify-center rounded-xl text-xs font-medium transition-all ${
                      isSelected
                        ? "bg-[#C05C74] text-white shadow-sm scale-105 font-bold"
                        : item.isSunday
                        ? "bg-[#FDFBF9] text-[#E5BAC5]"
                        : "bg-[#FAF0F3] text-[#241A16] hover:bg-[#F9E4E8]"
                    }`}
                  >
                    <span>{item.dayNumber}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl bg-[#FAF0F3] p-4 text-xs text-[#73565F]">
              💡 <strong>Dica:</strong> Qualquer horário que você adicionar ou liberar aqui atualiza a página pública imediatamente!
            </div>
          </div>

          {/* Horários e Formulário Aberto */}
          <div className="rounded-3xl border border-[#F1D6DC] bg-white p-6 shadow-xs lg:col-span-7">
            
            <div className="border-b border-[#F1D6DC]/60 pb-4">
              <h3 className="font-serif text-xl text-[#241A16]">
                Horários de {formatDisplayDate(selectedDate)}
              </h3>
              <p className="text-xs text-[#8C6E78]">
                Gerencie as vagas existentes ou crie novos horários de atendimento.
              </p>
            </div>

            {/* ========================================================================= */}
            {/* ⚡ NOVO FORMULÁRIO DE ATENDIMENTO (MODELO INÍCIO E TÉRMINO) */}
            {/* ========================================================================= */}
            <form onSubmit={handleCreateAppointment} className="mt-5 rounded-3xl border border-[#F1D6DC] bg-[#FAF0F3] p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#F1D6DC]/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#F9E4E8] text-sm">
                    📅
                  </span>
                  <span className="font-serif text-sm font-semibold uppercase tracking-wider text-[#A8445B]">
                    Adicionar Novo Atendimento
                  </span>
                </div>
                <span className="text-[0.7rem] text-[#8C6E78]">
                  Campos com <span className="text-red-500 font-bold">*</span> são obrigatórios
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                
                {/* Linha 1: Nome da Cliente e Serviço */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* 1. NOME DA CLIENTE */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                      Nome da Cliente <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      ref={clientNameInputRef}
                      type="text"
                      placeholder="Ex: Mariana Silva"
                      value={newClientName}
                      onChange={(e) => {
                        setNewClientName(e.target.value);
                        if (formErrors.clientName) {
                          setFormErrors((prev) => ({ ...prev, clientName: false }));
                        }
                      }}
                      className={`mt-1 w-full rounded-xl bg-white p-2.5 text-sm text-[#241A16] outline-none transition-all ${
                        shakingFields.clientName
                          ? "animate-shake border-2 border-red-500 ring-2 ring-red-200"
                          : formErrors.clientName
                          ? "border-2 border-red-500 ring-1 ring-red-200"
                          : "border border-[#F1D6DC] focus:border-[#C05C74]"
                      }`}
                    />
                    {formErrors.clientName && (
                      <p className="mt-1 text-[0.7rem] font-medium text-red-600">
                        Esse campo é obrigatório
                      </p>
                    )}
                  </div>

                  {/* 2. SERVIÇO */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                      Serviço <span className="text-red-500 font-bold">*</span>
                    </label>
                    <select
                      ref={serviceNameSelectRef}
                      value={newServiceName}
                      onChange={(e) => {
                        setNewServiceName(e.target.value);
                        if (formErrors.serviceName) {
                          setFormErrors((prev) => ({ ...prev, serviceName: false }));
                        }
                      }}
                      className={`mt-1 w-full rounded-xl bg-white p-2.5 text-sm text-[#241A16] outline-none transition-all ${
                        shakingFields.serviceName
                          ? "animate-shake border-2 border-red-500 ring-2 ring-red-200"
                          : formErrors.serviceName
                          ? "border-2 border-red-500 ring-1 ring-red-200"
                          : "border border-[#F1D6DC] focus:border-[#C05C74]"
                      }`}
                    >
                      <option value="">Selecione o serviço...</option>
                      {POPULAR_SERVICES.map((srv) => (
                        <option key={srv} value={srv}>
                          {srv}
                        </option>
                      ))}
                    </select>
                    {formErrors.serviceName && (
                      <p className="mt-1 text-[0.7rem] font-medium text-red-600">
                        Esse campo é obrigatório
                      </p>
                    )}
                  </div>
                </div>

                {/* Linha 2: Data e Status */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* 3. DATA */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                      Data <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      ref={dateInputRef}
                      type="date"
                      value={newDate}
                      onChange={(e) => {
                        setNewDate(e.target.value);
                        if (formErrors.date) {
                          setFormErrors((prev) => ({ ...prev, date: false }));
                        }
                      }}
                      className={`mt-1 w-full rounded-xl bg-white p-2.5 text-sm text-[#241A16] outline-none transition-all ${
                        shakingFields.date
                          ? "animate-shake border-2 border-red-500 ring-2 ring-red-200"
                          : formErrors.date
                          ? "border-2 border-red-500 ring-1 ring-red-200"
                          : "border border-[#F1D6DC] focus:border-[#C05C74]"
                      }`}
                    />
                    {formErrors.date && (
                      <p className="mt-1 text-[0.7rem] font-medium text-red-600">
                        Esse campo é obrigatório
                      </p>
                    )}
                  </div>

                  {/* 6. STATUS */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                      Status <span className="text-red-500 font-bold">*</span>
                    </label>
                    <select
                      ref={statusSelectRef}
                      value={newStatus}
                      onChange={(e) => {
                        setNewStatus(e.target.value as "booked" | "blocked");
                        if (formErrors.status) {
                          setFormErrors((prev) => ({ ...prev, status: false }));
                        }
                      }}
                      className={`mt-1 w-full rounded-xl bg-white p-2.5 text-sm text-[#241A16] outline-none transition-all ${
                        shakingFields.status
                          ? "animate-shake border-2 border-red-500 ring-2 ring-red-200"
                          : formErrors.status
                          ? "border-2 border-red-500 ring-1 ring-red-200"
                          : "border border-[#F1D6DC] focus:border-[#C05C74]"
                      }`}
                    >
                      <option value="booked">🔴 Ocupado (Agendamento)</option>
                      <option value="blocked">⚪ Bloqueado (Indisponível)</option>
                    </select>
                    {formErrors.status && (
                      <p className="mt-1 text-[0.7rem] font-medium text-red-600">
                        Esse campo é obrigatório
                      </p>
                    )}
                  </div>
                </div>

                {/* Linha 3: Horários lado a lado (4. Começa | 5. Termina) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* 4. COMEÇA */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                      Começa <span className="text-red-500 font-bold">*</span>
                    </label>
                    <select
                      ref={startTimeSelectRef}
                      value={newStartTime}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      className={`mt-1 w-full rounded-xl bg-white p-2.5 font-mono text-sm text-[#241A16] outline-none transition-all ${
                        shakingFields.startTime
                          ? "animate-shake border-2 border-red-500 ring-2 ring-red-200"
                          : formErrors.startTime
                          ? "border-2 border-red-500 ring-1 ring-red-200"
                          : "border border-[#F1D6DC] focus:border-[#C05C74]"
                      }`}
                    >
                      <option value="">Selecione o início...</option>
                      {ALL_START_TIMES.map((time) => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                    {formErrors.startTime && (
                      <p className="mt-1 text-[0.7rem] font-medium text-red-600">
                        Esse campo é obrigatório
                      </p>
                    )}
                  </div>

                  {/* 5. TERMINA */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                      Termina <span className="text-red-500 font-bold">*</span>
                    </label>
                    <select
                      ref={endTimeSelectRef}
                      value={newEndTime}
                      onChange={(e) => handleEndTimeChange(e.target.value)}
                      className={`mt-1 w-full rounded-xl bg-white p-2.5 font-mono text-sm text-[#241A16] outline-none transition-all ${
                        shakingFields.endTime
                          ? "animate-shake border-2 border-red-500 ring-2 ring-red-200"
                          : formErrors.endTime
                          ? "border-2 border-red-500 ring-1 ring-red-200"
                          : "border border-[#F1D6DC] focus:border-[#C05C74]"
                      }`}
                    >
                      <option value="">
                        {newStartTime ? "Selecione o término..." : "Escolha o início primeiro"}
                      </option>
                      {availableEndTimes.map((time) => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                    {formErrors.endTime && (
                      <p className="mt-1 text-[0.7rem] font-medium text-red-600">
                        Esse campo é obrigatório
                      </p>
                    )}
                  </div>
                </div>

                {/* Linha 4: 7. Telefone (OPCIONAL) */}
                <div>
                  <label className="block text-xs font-semibold text-[#8C6E78] uppercase">
                    Telefone / WhatsApp <span className="font-normal text-[0.68rem] text-[#C4A6AF] lowercase">(opcional)</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="(11) 98765-4321"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(formatPhoneBR(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#F1D6DC] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#C05C74]"
                  />
                </div>

                {/* Botão de Gravação */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-2xl bg-[#C05C74] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#A8445B] disabled:bg-[#E5BAC5] flex items-center gap-2"
                  >
                    {isPending ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        <span>Salvando atendimento...</span>
                      </>
                    ) : (
                      <>
                        <span>+ Salvar Atendimento</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            </form>

            {/* Lista dos Horários do Dia */}
            {isPending ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#8C6E78]">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#C05C74] border-t-transparent" />
                <p className="mt-2 text-xs">Atualizando horários...</p>
              </div>
            ) : slots.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[#F1D6DC] p-8 text-center text-[#8C6E78]">
                <p className="font-serif text-base text-[#241A16]">Nenhum horário cadastrado para este dia</p>
                <p className="mt-1 text-xs text-[#8C6E78]">
                  Use o chat inteligente acima (ex: <em>"Vou atender das 08h às 10h"</em>) ou adicione horários avulsos no campo acima.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                
                {/* BARRA DE AÇÕES EM LOTE */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-[#F1D6DC] px-4 py-3 shadow-2xs">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-[#241A16] select-none">
                    <input
                      type="checkbox"
                      checked={slots.length > 0 && selectedSlotTimes.length === slots.length}
                      onChange={handleToggleSelectAll}
                      className="h-4 w-4 rounded border-[#F1D6DC] accent-[#C05C74] cursor-pointer"
                    />
                    <span>Selecionar Todos ({slots.length})</span>
                    {selectedSlotTimes.length > 0 && (
                      <span className="rounded-full bg-[#F9E4E8] px-2 py-0.5 text-[0.68rem] text-[#A8445B] font-bold">
                        {selectedSlotTimes.length} selecionados
                      </span>
                    )}
                  </label>

                  <div className="flex items-center gap-2">
                    {selectedSlotTimes.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeleteSelectedSlots}
                        className="flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-red-700 transition-colors"
                      >
                        <span>🗑️ Excluir Selecionados ({selectedSlotTimes.length})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDeleteAllSlotsForDay}
                      className="flex items-center gap-1 rounded-xl border border-red-200 bg-red-50/60 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors"
                    >
                      <span>Limpar Todos do Dia</span>
                    </button>
                  </div>
                </div>

                {/* LISTA DOS ATENDIMENTOS */}
                {groupedSlotCards.map((group) => {
                  const isBooked = group.status === "booked";
                  const isBlocked = group.status === "blocked";
                  const isSelected = selectedSlotTimes.includes(group.id);

                  return (
                    <div
                      key={group.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? "border-[#C05C74] ring-2 ring-[#C05C74]/30 bg-[#FFF6F8]"
                          : isBooked
                          ? "border-[#C05C74]/30 bg-[#FAF0F3]"
                          : isBlocked
                          ? "border-gray-200 bg-gray-50 opacity-60"
                          : "border-[#F1D6DC] bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Checkbox de seleção do atendimento */}
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectGroup(group)}
                          className="mt-1 h-4 w-4 rounded border-[#F1D6DC] accent-[#C05C74] cursor-pointer shrink-0"
                        />

                        <div className="flex-1 min-w-0">
                          {/* 1. Nome da cliente em destaque, maior que o resto + Badge de Status */}
                          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5">
                            <h3 className="font-serif text-lg font-bold text-[#241A16] leading-tight truncate">
                              {isBooked
                                ? (group.clientName || "Cliente")
                                : isBlocked
                                ? "Horário Bloqueado"
                                : "Horário Livre"}
                            </h3>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider ${
                                isBooked
                                  ? "bg-[#C05C74] text-white"
                                  : isBlocked
                                  ? "bg-gray-200 text-gray-700"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {isBooked ? "Ocupado" : isBlocked ? "Bloqueado" : "Livre"}
                            </span>
                            {group.isCustom && (
                              <span className="rounded-full bg-[#F9E4E8] px-2 py-0.5 text-[0.62rem] font-medium text-[#A8445B]">
                                Personalizado
                              </span>
                            )}
                          </div>

                          {/* 2. Serviço */}
                          <p className="mt-0.5 text-xs font-medium text-[#A8445B]">
                            {isBooked
                              ? (group.serviceName || "Atendimento")
                              : isBlocked
                              ? "Indisponível para agendamento"
                              : "Disponível no site"}
                          </p>

                          {/* 3. Horário à esquerda e Duração alinhada à direita na mesma linha */}
                          <div className="mt-2.5 flex items-center justify-between gap-4 border-t border-[#F1D6DC]/60 pt-2 text-xs text-[#73565F] font-mono">
                            <span>
                              Horário: {group.endTime ? `das ${group.startTime} às ${group.endTime}` : group.startTime}
                            </span>
                            {group.durationText && (
                              <span className="font-bold text-[#A8445B]">
                                {group.durationText}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Botões de Ação */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleGroup(group)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            isBooked
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-[#C05C74] text-white hover:bg-[#A8445B]"
                          }`}
                        >
                          {isBooked ? "Liberar Vaga" : "Marcar Ocupado"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...group.rawSlots[0] })}
                          className="rounded-full border border-[#F1D6DC] bg-white px-3 py-1.5 text-xs font-medium text-[#241A16] hover:bg-[#F9E4E8]"
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(group)}
                          title="Excluir este atendimento"
                          className="grid h-8 w-8 place-items-center rounded-full text-red-600 hover:bg-red-50 transition-colors"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </>
    ) : (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-[#F1D6DC] bg-white p-6 shadow-xs">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#241A16]">
                  Opiniões & Sugestões do Público
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#8C6E78]">
                  Ideias e comentários enviados pelas clientes de forma anônima no site.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefreshSuggestions}
                disabled={isRefreshingSuggestions}
                className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[#F1D6DC] bg-[#FAF0F3] px-4 py-2 text-xs font-medium text-[#A8445B] hover:bg-[#F9E4E8] transition-colors disabled:opacity-60"
              >
                <span>🔄</span>
                <span>{isRefreshingSuggestions ? "Atualizando..." : "Recarregar"}</span>
              </button>
            </div>

            {suggestions.length === 0 ? (
              <div className="rounded-3xl border border-[#F1D6DC] bg-white p-12 text-center shadow-xs">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FAF0F3] text-2xl text-[#C05C74]">
                  💬
                </span>
                <h3 className="mt-4 font-serif text-lg text-[#241A16]">Nenhuma opinião recebida ainda</h3>
                <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-[#8C6E78]">
                  Quando as clientes enviarem sugestões de novos serviços pelo formulário do site, elas aparecerão listadas aqui para você.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {suggestions.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#F1D6DC] bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 pb-3">
                        <span className="rounded-full bg-[#FAF0F3] px-2.5 py-1 text-[0.7rem] font-medium text-[#A8445B]">
                          💡 Sugestão do Site
                        </span>
                        <span className="text-[0.7rem] text-[#8C6E78]">
                          {formatSuggestionDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-[#241A16] whitespace-pre-wrap">
                        {item.content}
                      </p>
                    </div>

                    <div className="mt-5 flex justify-end border-t border-[#F1D6DC]/50 pt-3">
                      <button
                        type="button"
                        onClick={() => handleDeleteSuggestion(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors"
                      >
                        <span>🗑️</span>
                        <span>Excluir</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Modal: Apenas para Detalhes de Cliente se clicar em 'Editar' */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-[#F1D6DC]">
            <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 pb-3">
              <h4 className="font-serif text-lg text-[#241A16]">
                Editar Atendimento ({editingSlot.startTime || editingSlot.timeSlot} às {editingSlot.endTime || editingSlot.timeSlot})
              </h4>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="grid h-8 w-8 place-items-center rounded-full text-[#8C6E78] hover:bg-[#F9E4E8]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#8C6E78] uppercase">Status</label>
                <select
                  value={editingSlot.status === "blocked" ? "blocked" : "booked"}
                  onChange={(e) =>
                    setEditingSlot({
                      ...editingSlot,
                      status: e.target.value as "booked" | "blocked",
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#F1D6DC] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#C05C74]"
                >
                  <option value="booked">🔴 Ocupado (Marcado com cliente)</option>
                  <option value="blocked">⚪ Bloqueado (Indisponível)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8C6E78] uppercase">Nome da Cliente</label>
                <input
                  type="text"
                  placeholder="Ex: Mariana Silva"
                  value={editingSlot.clientName || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, clientName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#F1D6DC] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#C05C74]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8C6E78] uppercase">Telefone / WhatsApp</label>
                <input
                  type="text"
                  placeholder="Ex: (11) 98765-4321"
                  value={editingSlot.clientPhone || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, clientPhone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#F1D6DC] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#C05C74]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8C6E78] uppercase">Serviço Agendado</label>
                <input
                  type="text"
                  placeholder="Ex: Extensão Fox"
                  value={editingSlot.serviceName || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, serviceName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#F1D6DC] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#C05C74]"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {POPULAR_SERVICES.slice(0, 4).map((srv) => (
                    <button
                      key={srv}
                      type="button"
                      onClick={() => setEditingSlot({ ...editingSlot, serviceName: srv })}
                      className="rounded-full bg-[#F9E4E8] px-2 py-0.5 text-[0.68rem] text-[#A8445B] hover:bg-[#F3D1D9]"
                    >
                      + {srv}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#F1D6DC]/60 pt-4">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="rounded-full border border-[#F1D6DC] px-4 py-2 text-xs font-medium text-[#241A16] hover:bg-[#F9E4E8]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-full bg-[#C05C74] px-5 py-2 text-xs font-medium text-white hover:bg-[#A8445B]"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
