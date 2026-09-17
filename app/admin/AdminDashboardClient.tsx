"use client";

import { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import { AdminSlotItem } from "@/lib/db-schedule";
import { parseScheduleText, ParsedDayPlan } from "@/lib/schedule-parser";
import {
  fetchAdminDay,
  updateSlotStatusAction,
  deleteSlotAction,
  deleteMultipleSlotsAction,
  deleteAllSlotsForDateAction,
  batchApplyScheduleAction,
  logoutAction,
} from "./schedule-actions";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const POPULAR_SERVICES = [
  "Extensão Fox",
  "Extensão Kim Kardashian",
  "Volume Brasileiro",
  "Volume Russo",
  "Volume Egípcio",
  "Brow Lamination",
  "Design com Henna",
  "Hydra Gloss",
  "Limpeza de Pele",
  "Manutenção",
];

const QUICK_HOURS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"
];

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

// Agrupa slots consecutivos do mesmo cliente/atendimento em um único card amigável
export function groupContiguousSlots(slots: AdminSlotItem[]): GroupedSlotCard[] {
  if (!slots || slots.length === 0) return [];

  const sorted = [...slots].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
  const groups: GroupedSlotCard[] = [];

  for (const slot of sorted) {
    const prevGroup = groups[groups.length - 1];

    let canMerge = false;
    if (prevGroup && prevGroup.status === slot.status && slot.status === "booked") {
      const lastSlotTime = prevGroup.timeSlots[prevGroup.timeSlots.length - 1];
      const diff = timeToMinutes(slot.timeSlot) - timeToMinutes(lastSlotTime);

      // Blocos consecutivos de 30 minutos
      if (diff === 30) {
        const c1 = (prevGroup.clientName || "").toLowerCase().trim();
        const c2 = (slot.clientName || "").toLowerCase().trim();
        const n1 = (prevGroup.notes || "").toLowerCase().trim();
        const n2 = (slot.notes || "").toLowerCase().trim();

        // Mesmo cliente ou variação (ex: "Laura" e "Laura Ferrari")
        const clientMatches =
          (c1 && c2 && (c1 === c2 || c1.includes(c2) || c2.includes(c1))) ||
          (!c1 && !c2) ||
          (c1 === "cliente" || c2 === "cliente");

        // Mesmas anotações de intervalo (ex: "Atendimento das 12:00 até as 13:30")
        const notesMatch =
          (n1 && n2 && (n1 === n2 || n1.includes(n2) || n2.includes(n1))) || (!n1 && !n2);

        if (clientMatches || notesMatch) {
          canMerge = true;
        }
      }
    }

    if (canMerge && prevGroup) {
      prevGroup.timeSlots.push(slot.timeSlot);
      prevGroup.rawSlots.push(slot);

      // Determinar horário de fim a partir das notas ou somando 30min ao último bloco
      const combinedNotes = `${prevGroup.notes || ""} ${slot.notes || ""}`;
      const noteEndMatch = combinedNotes.match(/at[eé]\s+(?:as?|às?|ás?)?\s*([01]?\d|2[0-3]):([0-5]\d)/i);
      if (noteEndMatch) {
        prevGroup.endTime = `${noteEndMatch[1].padStart(2, "0")}:${noteEndMatch[2]}`;
      } else {
        prevGroup.endTime = minutesToTime(timeToMinutes(slot.timeSlot) + 30);
      }

      if ((!prevGroup.clientName || prevGroup.clientName === "Cliente") && slot.clientName) {
        prevGroup.clientName = slot.clientName;
      }
      if (!prevGroup.serviceName && slot.serviceName) {
        prevGroup.serviceName = slot.serviceName;
      }
      if (!prevGroup.notes && slot.notes) {
        prevGroup.notes = slot.notes;
      }

      const durMins = Math.max(30, timeToMinutes(prevGroup.endTime) - timeToMinutes(prevGroup.startTime));
      const durHours = Math.floor(durMins / 60);
      const remMins = durMins % 60;
      prevGroup.durationText =
        durHours > 0 ? `${durHours}h${remMins > 0 ? remMins + "min" : ""}` : `${remMins} min`;
    } else {
      let endTime = minutesToTime(timeToMinutes(slot.timeSlot) + 30);
      if (slot.notes) {
        const noteEndMatch = slot.notes.match(/at[eé]\s+(?:as?|às?|ás?)?\s*([01]?\d|2[0-3]):([0-5]\d)/i);
        if (noteEndMatch) {
          endTime = `${noteEndMatch[1].padStart(2, "0")}:${noteEndMatch[2]}`;
        }
      }

      const durMins = Math.max(30, timeToMinutes(endTime) - timeToMinutes(slot.timeSlot));
      const durHours = Math.floor(durMins / 60);
      const remMins = durMins % 60;
      const durationText =
        durHours > 0 ? `${durHours}h${remMins > 0 ? remMins + "min" : ""}` : `${remMins} min`;

      groups.push({
        id: `${slot.date}_${slot.timeSlot}`,
        timeSlots: [slot.timeSlot],
        startTime: slot.timeSlot,
        endTime,
        durationText,
        status: slot.status,
        clientName: slot.clientName,
        clientPhone: slot.clientPhone,
        serviceName: slot.serviceName,
        notes: slot.notes,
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
}: {
  initialDate: string;
  initialSlots: AdminSlotItem[];
  initialIsOpen: boolean;
}) {
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [slots, setSlots] = useState<AdminSlotItem[]>(initialSlots);
  const [isOpen, setIsOpen] = useState<boolean>(initialIsOpen);
  const [isPending, startTransition] = useTransition();
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Seleção múltipla de horários para exclusão em lote
  const [selectedSlotTimes, setSelectedSlotTimes] = useState<string[]>([]);

  // Formulário Rápido de Adição (JÁ ABERTO NA TELA)
  const [newSlotTime, setNewSlotTime] = useState<string>("07:00");
  const [newSlotStatus, setNewSlotStatus] = useState<"available" | "booked">("available");

  // Chat Assistente Inteligente (JÁ ABERTO NA TELA)
  const [chatInput, setChatInput] = useState<string>("");
  const [parsedPlans, setParsedPlans] = useState<ParsedDayPlan[] | null>(null);

  // Modal para editar detalhes de agendamento de cliente
  const [editingSlot, setEditingSlot] = useState<AdminSlotItem | null>(null);

  // Navegação de mês
  const [currentYear, setCurrentYear] = useState<number>(() => Number(initialDate.split("-")[0]));
  const [currentMonth, setCurrentMonth] = useState<number>(() => Number(initialDate.split("-")[1]) - 1);

  // Agrupamento dos slots consecutivos do mesmo atendimento/cliente em um único card amigável
  const groupedSlotCards = useMemo(() => groupContiguousSlots(slots), [slots]);

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setEditingSlot(null);
    setFeedbackMessage(null);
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

  // Alternância rápida de status para slot único ou grupo completo de atendimento
  const handleToggleGroup = (group: GroupedSlotCard) => {
    const nextStatus = group.status === "booked" ? "available" : "booked";

    setSlots((prev) =>
      prev.map((s) =>
        group.timeSlots.includes(s.timeSlot) ? { ...s, status: nextStatus } : s
      )
    );

    startTransition(async () => {
      for (const t of group.timeSlots) {
        await updateSlotStatusAction({
          date: selectedDate,
          timeSlot: t,
          status: nextStatus,
          clientName: nextStatus === "booked" ? group.clientName : undefined,
          serviceName: nextStatus === "booked" ? group.serviceName : undefined,
          notes: nextStatus === "booked" ? group.notes : undefined,
        });
      }
      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setFeedbackMessage(
        nextStatus === "available"
          ? `Atendimento (${group.clientName || "Cliente"}, ${group.startTime} às ${group.endTime}) liberado com sucesso!`
          : `Horários marcados como ocupados!`
      );
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  const handleQuickToggle = (slot: AdminSlotItem) => {
    const targetGroup = groupedSlotCards.find((g) => g.timeSlots.includes(slot.timeSlot));
    if (targetGroup && targetGroup.timeSlots.length > 1) {
      handleToggleGroup(targetGroup);
      return;
    }

    const nextStatus = slot.status === "available" ? "booked" : "available";
    const updated: AdminSlotItem = {
      ...slot,
      status: nextStatus,
    };

    setSlots((prev) =>
      prev.map((s) => (s.timeSlot === slot.timeSlot ? updated : s))
    );

    startTransition(async () => {
      await updateSlotStatusAction({
        date: selectedDate,
        timeSlot: slot.timeSlot,
        status: nextStatus,
        clientName: slot.clientName,
        clientPhone: slot.clientPhone,
        serviceName: slot.serviceName,
        notes: slot.notes,
      });
      setFeedbackMessage(`Horário das ${slot.timeSlot} alterado para ${nextStatus === "available" ? "Disponível" : "Ocupado"}!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  // Adicionar Horário Rápido (Formulário aberto na tela)
  const handleAddSlotInline = () => {
    if (!newSlotTime.trim()) return;

    const formattedTime = newSlotTime.trim();
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(formattedTime)) {
      alert("Por favor, selecione ou digite um horário válido no formato HH:mm");
      return;
    }

    startTransition(async () => {
      await updateSlotStatusAction({
        date: selectedDate,
        timeSlot: formattedTime,
        status: newSlotStatus,
      });

      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setFeedbackMessage(`Horário das ${formattedTime} adicionado com sucesso!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  // Remover grupo completo de atendimento (ex: 4 slots de 1h30 em um único clique)
  const handleDeleteGroup = (group: GroupedSlotCard) => {
    const label =
      group.timeSlots.length > 1
        ? `o atendimento (${group.clientName || "Cliente"}, começa ${group.startTime} acaba ${group.endTime})`
        : `o horário das ${group.startTime}`;

    if (!confirm(`Remover ${label}?`)) return;

    startTransition(async () => {
      await deleteMultipleSlotsAction(selectedDate, group.timeSlots);
      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setSelectedSlotTimes((prev) => prev.filter((t) => !group.timeSlots.includes(t)));
      setFeedbackMessage(`${label} removido com sucesso!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  // Remover Horário Individual
  const handleDeleteSlot = (timeSlot: string) => {
    const targetGroup = groupedSlotCards.find((g) => g.timeSlots.includes(timeSlot));
    if (targetGroup && targetGroup.timeSlots.length > 1) {
      handleDeleteGroup(targetGroup);
      return;
    }

    if (!confirm(`Remover o horário das ${timeSlot}?`)) return;

    startTransition(async () => {
      await deleteSlotAction(selectedDate, timeSlot);
      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setSelectedSlotTimes((prev) => prev.filter((t) => t !== timeSlot));
      setFeedbackMessage(`Horário das ${timeSlot} removido!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  // Seleção e Exclusão em Massa
  const handleToggleSelectAll = () => {
    if (selectedSlotTimes.length === slots.length) {
      setSelectedSlotTimes([]);
    } else {
      setSelectedSlotTimes(slots.map((s) => s.timeSlot));
    }
  };

  const handleToggleSelectGroup = (group: GroupedSlotCard) => {
    const allSelected = group.timeSlots.every((t) => selectedSlotTimes.includes(t));
    if (allSelected) {
      setSelectedSlotTimes((prev) => prev.filter((t) => !group.timeSlots.includes(t)));
    } else {
      setSelectedSlotTimes((prev) => Array.from(new Set([...prev, ...group.timeSlots])));
    }
  };

  const handleToggleSelectSlot = (timeSlot: string) => {
    setSelectedSlotTimes((prev) =>
      prev.includes(timeSlot) ? prev.filter((t) => t !== timeSlot) : [...prev, timeSlot]
    );
  };

  const handleDeleteSelectedSlots = () => {
    if (selectedSlotTimes.length === 0) return;
    if (!confirm(`Excluir os ${selectedSlotTimes.length} horários selecionados deste dia?`)) return;

    startTransition(async () => {
      await deleteMultipleSlotsAction(selectedDate, selectedSlotTimes);
      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      const count = selectedSlotTimes.length;
      setSelectedSlotTimes([]);
      setFeedbackMessage(`${count} horários excluídos com sucesso!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  const handleDeleteAllSlotsForDay = () => {
    if (slots.length === 0) return;
    if (!confirm(`Excluir TODOS os ${slots.length} horários cadastrados para ${formatDisplayDate(selectedDate)}?`)) return;

    startTransition(async () => {
      await deleteAllSlotsForDateAction(selectedDate);
      const res = await fetchAdminDay(selectedDate);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setSelectedSlotTimes([]);
      setFeedbackMessage(`Todos os horários deste dia foram excluídos!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  // Salvar detalhes do modal de agendamento (aplica a todos os slots do atendimento se agrupado)
  const handleSaveEdit = () => {
    if (!editingSlot) return;

    const targetSlot = { ...editingSlot };
    const targetGroup = groupedSlotCards.find((g) => g.timeSlots.includes(targetSlot.timeSlot));
    const affectedTimes = targetGroup ? targetGroup.timeSlots : [targetSlot.timeSlot];

    setSlots((prev) =>
      prev.map((s) =>
        affectedTimes.includes(s.timeSlot)
          ? {
              ...s,
              status: targetSlot.status,
              clientName: targetSlot.clientName,
              clientPhone: targetSlot.clientPhone,
              serviceName: targetSlot.serviceName,
              notes: targetSlot.notes,
            }
          : s
      )
    );

    startTransition(async () => {
      for (const t of affectedTimes) {
        await updateSlotStatusAction({
          date: selectedDate,
          timeSlot: t,
          status: targetSlot.status,
          clientName: targetSlot.clientName,
          clientPhone: targetSlot.clientPhone,
          serviceName: targetSlot.serviceName,
          notes: targetSlot.notes,
        });
      }
      setEditingSlot(null);
      setFeedbackMessage(`Dados do atendimento salvos com sucesso!`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    });
  };

  // Parser do Chat Inteligente
  const handleProcessChat = () => {
    if (!chatInput.trim()) return;
    const plans = parseScheduleText(chatInput);
    if (plans.length === 0) {
      alert("Não consegui identificar dias e horários no texto. Tente algo como: 'Segunda 7h e 8h30. Terça 14h'");
      return;
    }
    setParsedPlans(plans);
  };

  // Aplicar Horários do Chat no Banco
  const handleConfirmChatPlans = () => {
    if (!parsedPlans || parsedPlans.length === 0) return;

    startTransition(async () => {
      const res = await batchApplyScheduleAction(parsedPlans);
      setParsedPlans(null);
      setChatInput("");
      const updatedDay = await fetchAdminDay(selectedDate);
      setSlots(updatedDay.slots);
      setIsOpen(updatedDay.isOpen);
      setFeedbackMessage(`Perfeito! ${res.count} horários organizados e salvos com sucesso!`);
      setTimeout(() => setFeedbackMessage(null), 4000);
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
  const availableCount = slots.filter((s) => s.status === "available").length;

  return (
    <div className="min-h-screen bg-[#FBF7F4] pb-16">
      
      {/* Topo do Painel */}
      <header className="border-b border-[#EFD9CE] bg-white shadow-xs sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#B06A47] text-white font-serif font-bold">
              FV
            </div>
            <div>
              <h1 className="font-serif text-lg text-[#241A16] leading-tight">Studio Flávia Viana</h1>
              <span className="text-xs text-[#82706A]">Painel de Gestão de Horários</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/horarios"
              target="_blank"
              className="rounded-full border border-[#EFD9CE] bg-[#FBF7F4] px-4 py-2 text-xs font-medium text-[#8A4F34] transition-colors hover:bg-[#F3DFD4]"
            >
              👁️ Ver Site Público
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-full border border-[#EFD9CE] bg-white px-4 py-2 text-xs font-medium text-[#241A16] transition-colors hover:border-[#B06A47] hover:text-[#B06A47]"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        
        {/* Banner de Feedback */}
        {feedbackMessage && (
          <div className="mb-6 flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-sm text-emerald-800 animate-fadeIn">
            <span>✓ {feedbackMessage}</span>
            <button type="button" onClick={() => setFeedbackMessage(null)} className="text-xs font-bold text-emerald-600">✕</button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🤖 NOVO CHAT ASSISTENTE DE HORÁRIOS (JÁ ABERTO E VISÍVEL NO TOPO) */}
        {/* ========================================================================= */}
        <section className="mb-8 rounded-3xl border border-[#EFD9CE] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#F3DFD4] text-lg">
              💬
            </span>
            <div>
              <h2 className="font-serif text-lg font-medium text-[#241A16]">
                Descarregar Horários da Semana (Chat Inteligente)
              </h2>
              <p className="text-xs text-[#82706A]">
                Escreva seus horários do jeito que você fala. O assistente organiza tudo e coloca na sua agenda!
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col md:flex-row gap-3">
            <textarea
              rows={2}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Exemplo: Segunda tenho às 7h e 8h30. Terça só às 14h. Sábado tô livre 8h, 9h30 e 11h"
              className="flex-1 resize-none rounded-2xl border border-[#EFD9CE] bg-[#FBF7F4] p-3 text-sm text-[#241A16] outline-none placeholder:text-[#B7A79F] focus:border-[#B06A47] focus:bg-white transition-colors"
            />
            <button
              type="button"
              disabled={!chatInput.trim()}
              onClick={handleProcessChat}
              className="self-end md:self-stretch rounded-2xl bg-[#B06A47] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[#8A4F34] disabled:bg-[#D6BCAC]"
            >
              Organizar Horários ⚡
            </button>
          </div>

          {/* Resultado Interpretado do Chat */}
          {parsedPlans && (
            <div className="mt-4 rounded-2xl border border-[#B06A47]/30 bg-[#FBF1EC] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A4F34]">
                  ✓ Horários Identificados pelo Assistente:
                </span>
                <button
                  type="button"
                  onClick={() => setParsedPlans(null)}
                  className="text-xs text-[#82706A] hover:text-[#241A16]"
                >
                  Cancelar
                </button>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {parsedPlans.map((plan) => (
                  <div key={plan.date} className="rounded-xl bg-white p-3.5 border border-[#EFD9CE] shadow-2xs">
                    <div className="flex items-center justify-between">
                      <p className="font-serif text-sm capitalize text-[#241A16] font-medium">{plan.dayLabel}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setParsedPlans((prev) => {
                            if (!prev) return null;
                            const filtered = prev.filter((p) => p.date !== plan.date);
                            return filtered.length > 0 ? filtered : null;
                          });
                        }}
                        title="Remover esta data da prévia"
                        className="text-xs text-red-500 hover:text-red-700 font-bold px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {plan.items.map((item) => (
                        <div key={item.time} className="flex flex-col rounded-lg bg-[#FBF7F4] p-2 border border-[#EFD9CE]/60">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-sm font-bold text-[#241A16]">{item.time}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider ${
                                item.status === "booked"
                                  ? "bg-[#B06A47] text-white"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {item.status === "booked" ? "Ocupado (Atendendo)" : "Livre no site"}
                            </span>
                          </div>
                          {item.notes && (
                            <span className="mt-1 text-[0.7rem] text-[#6A574E] italic">
                              📝 {item.notes}
                            </span>
                          )}
                          {item.clientName && item.clientName !== "Cliente" && (
                            <span className="text-[0.7rem] text-[#82706A]">
                              👤 Cliente: <strong>{item.clientName}</strong>
                            </span>
                          )}
                        </div>
                      ))}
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

        {/* Resumo do Dia */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-[#EFD9CE] bg-white p-5 shadow-xs">
            <span className="text-xs text-[#82706A] uppercase tracking-wider font-semibold">Data Selecionada</span>
            <p className="mt-1 font-serif text-xl capitalize text-[#241A16]">{formatDisplayDate(selectedDate)}</p>
          </div>
          <div className="rounded-3xl border border-[#EFD9CE] bg-white p-5 shadow-xs">
            <span className="text-xs text-[#82706A] uppercase tracking-wider font-semibold">Horários Agendados</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#B06A47]">
              {bookedCount} {bookedCount === 1 ? "horário agendado" : "horários agendados"}
            </p>
          </div>
          <div className="rounded-3xl border border-[#EFD9CE] bg-white p-5 shadow-xs">
            <span className="text-xs text-[#82706A] uppercase tracking-wider font-semibold">Vagas Livres no Site</span>
            <p className="mt-1 font-serif text-2xl font-bold text-emerald-700">
              {availableCount} {availableCount === 1 ? "vaga livre" : "vagas livres"}
            </p>
          </div>
        </div>

        {/* Grid: Calendário e Slots */}
        <div className="grid gap-8 lg:grid-cols-12">

          {/* Calendário */}
          <div className="rounded-3xl border border-[#EFD9CE] bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#EFD9CE]/60 pb-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#241A16]">
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </h2>
                <p className="text-xs text-[#82706A]">Clique em um dia para gerenciar</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#EFD9CE] text-[#241A16] hover:bg-[#F3DFD4]"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#EFD9CE] text-[#241A16] hover:bg-[#F3DFD4]"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-2 text-center">
              {WEEKDAYS.map((w, idx) => (
                <span key={w} className={`text-xs font-semibold ${idx === 0 ? "text-[#B06A47]/60" : "text-[#82706A]"}`}>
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
                        ? "bg-[#B06A47] text-white shadow-sm scale-105 font-bold"
                        : item.isSunday
                        ? "bg-[#FDFBF9] text-[#D6BCAC]"
                        : "bg-[#FBF7F4] text-[#241A16] hover:bg-[#F3DFD4]"
                    }`}
                  >
                    <span>{item.dayNumber}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl bg-[#FBF1EC] p-4 text-xs text-[#6A574E]">
              💡 <strong>Dica:</strong> Qualquer horário que você adicionar ou liberar aqui atualiza a página pública imediatamente!
            </div>
          </div>

          {/* Horários e Formulário Aberto */}
          <div className="rounded-3xl border border-[#EFD9CE] bg-white p-6 shadow-xs lg:col-span-7">
            
            <div className="border-b border-[#EFD9CE]/60 pb-4">
              <h3 className="font-serif text-xl text-[#241A16]">
                Horários de {formatDisplayDate(selectedDate)}
              </h3>
              <p className="text-xs text-[#82706A]">
                Gerencie as vagas existentes ou crie novos horários de atendimento.
              </p>
            </div>

            {/* ========================================================================= */}
            {/* ⚡ FORMULÁRIO DE ADIÇÃO JÁ ABERTO NA TELA (SEM POPUP!) */}
            {/* ========================================================================= */}
            <div className="mt-5 rounded-2xl border border-[#EFD9CE] bg-[#FBF7F4] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A4F34]">
                  + Adicionar Horário neste dia:
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <input
                  type="time"
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  className="rounded-xl border border-[#EFD9CE] bg-white px-3 py-2 font-mono text-sm text-[#241A16] outline-none focus:border-[#B06A47]"
                />

                <select
                  value={newSlotStatus}
                  onChange={(e) => setNewSlotStatus(e.target.value as "available" | "booked")}
                  className="rounded-xl border border-[#EFD9CE] bg-white px-3 py-2 text-xs text-[#241A16] outline-none focus:border-[#B06A47]"
                >
                  <option value="available">🟢 Disponível (Livre no site)</option>
                  <option value="booked">🔴 Já Ocupado</option>
                </select>

                <button
                  type="button"
                  onClick={handleAddSlotInline}
                  className="rounded-xl bg-[#B06A47] px-4 py-2 text-xs font-medium text-white hover:bg-[#8A4F34] transition-colors shadow-2xs"
                >
                  + Adicionar
                </button>
              </div>

              {/* Atalhos Rápidos */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[0.68rem] text-[#82706A]">Atalhos:</span>
                {QUICK_HOURS.map((qh) => (
                  <button
                    key={qh}
                    type="button"
                    onClick={() => setNewSlotTime(qh)}
                    className={`rounded-md px-2 py-0.5 font-mono text-[0.68rem] transition-colors ${
                      newSlotTime === qh
                        ? "bg-[#B06A47] text-white"
                        : "bg-white border border-[#EFD9CE] text-[#8A4F34] hover:bg-[#F3DFD4]"
                    }`}
                  >
                    {qh}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista dos Horários do Dia */}
            {isPending ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#82706A]">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#B06A47] border-t-transparent" />
                <p className="mt-2 text-xs">Atualizando horários...</p>
              </div>
            ) : slots.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[#EFD9CE] p-8 text-center text-[#82706A]">
                <p className="font-serif text-base text-[#241A16]">Nenhum horário cadastrado para este dia</p>
                <p className="mt-1 text-xs text-[#82706A]">
                  Use o chat inteligente acima (ex: <em>"Vou atender das 08h às 10h"</em>) ou adicione horários avulsos no campo acima.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                
                {/* BARRA DE AÇÕES EM LOTE */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-[#EFD9CE] px-4 py-3 shadow-2xs">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-[#241A16] select-none">
                    <input
                      type="checkbox"
                      checked={slots.length > 0 && selectedSlotTimes.length === slots.length}
                      onChange={handleToggleSelectAll}
                      className="h-4 w-4 rounded border-[#EFD9CE] accent-[#B06A47] cursor-pointer"
                    />
                    <span>Selecionar Todos ({slots.length})</span>
                    {selectedSlotTimes.length > 0 && (
                      <span className="rounded-full bg-[#F3DFD4] px-2 py-0.5 text-[0.68rem] text-[#8A4F34] font-bold">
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

                {/* LISTA DOS HORÁRIOS / ATENDIMENTOS AGRUPADOS */}
                {groupedSlotCards.map((group) => {
                  const isBooked = group.status === "booked";
                  const isBlocked = group.status === "blocked";
                  const isMultiSlot = group.timeSlots.length > 1;
                  const isSelected = group.timeSlots.every((t) => selectedSlotTimes.includes(t));
                  const isPartiallySelected = !isSelected && group.timeSlots.some((t) => selectedSlotTimes.includes(t));

                  return (
                    <div
                      key={group.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? "border-[#B06A47] ring-2 ring-[#B06A47]/30 bg-[#FFF6F0]"
                          : isBooked
                          ? "border-[#B06A47]/30 bg-[#FBF1EC]"
                          : isBlocked
                          ? "border-gray-200 bg-gray-50 opacity-60"
                          : "border-[#EFD9CE] bg-white"
                      }`}
                    >
                      <div className="flex items-start sm:items-center gap-3">
                        {/* Checkbox de seleção (seleciona todos os slots do atendimento) */}
                        <input
                          type="checkbox"
                          checked={isSelected}
                          ref={(el) => {
                            if (el) el.indeterminate = isPartiallySelected;
                          }}
                          onChange={() => handleToggleSelectGroup(group)}
                          className="mt-1 sm:mt-0 h-4 w-4 rounded border-[#EFD9CE] accent-[#B06A47] cursor-pointer shrink-0"
                        />

                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-base sm:text-lg font-bold text-[#241A16]">
                              {isMultiSlot
                                ? `Começa ${group.startTime} acaba ${group.endTime}`
                                : group.startTime}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider ${
                                isBooked
                                  ? "bg-[#B06A47] text-white"
                                  : isBlocked
                                  ? "bg-gray-200 text-gray-700"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {isBooked ? "Ocupado" : isBlocked ? "Bloqueado" : "Disponível"}
                            </span>

                            {isMultiSlot && (
                              <span className="rounded-full bg-[#F3DFD4] px-2.5 py-0.5 text-[0.68rem] font-bold text-[#8A4F34]">
                                {group.durationText}
                              </span>
                            )}

                            {group.isCustom && (
                              <span className="rounded-full bg-[#F3DFD4] px-2 py-0.5 text-[0.62rem] font-medium text-[#8A4F34]">
                                Personalizado
                              </span>
                            )}
                          </div>

                          {isBooked && (group.clientName || group.serviceName) && (
                            <div className="mt-1.5 text-xs text-[#6A574E]">
                              {group.clientName && <span>👤 <strong>{group.clientName}</strong> </span>}
                              {group.serviceName && <span>• <em>{group.serviceName}</em></span>}
                            </div>
                          )}

                          {group.notes && (
                            <div className="mt-1 text-[0.7rem] text-[#82706A] italic">
                              📝 {group.notes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleToggleGroup(group)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            isBooked
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-[#B06A47] text-white hover:bg-[#8A4F34]"
                          }`}
                        >
                          {isBooked ? "Liberar Vaga" : "Marcar Ocupado"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...group.rawSlots[0] })}
                          className="rounded-full border border-[#EFD9CE] bg-white px-3 py-1.5 text-xs font-medium text-[#241A16] hover:bg-[#F3DFD4]"
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(group)}
                          title={isMultiSlot ? "Excluir este atendimento" : "Excluir este horário"}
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

      </main>

      {/* Modal: Apenas para Detalhes de Cliente se clicar em 'Editar' */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-[#EFD9CE]">
            <div className="flex items-center justify-between border-b border-[#EFD9CE]/60 pb-3">
              <h4 className="font-serif text-lg text-[#241A16]">
                Editar Horário das {editingSlot.timeSlot}
              </h4>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="grid h-8 w-8 place-items-center rounded-full text-[#82706A] hover:bg-[#F3DFD4]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#82706A] uppercase">Status</label>
                <select
                  value={editingSlot.status}
                  onChange={(e) =>
                    setEditingSlot({
                      ...editingSlot,
                      status: e.target.value as "available" | "booked" | "blocked",
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#EFD9CE] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#B06A47]"
                >
                  <option value="available">🟢 Disponível (Livre no site)</option>
                  <option value="booked">🔴 Ocupado (Marcado com cliente)</option>
                  <option value="blocked">⚪ Bloqueado (Indisponível)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#82706A] uppercase">Nome da Cliente</label>
                <input
                  type="text"
                  placeholder="Ex: Mariana Silva"
                  value={editingSlot.clientName || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, clientName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#EFD9CE] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#B06A47]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#82706A] uppercase">Telefone / WhatsApp</label>
                <input
                  type="text"
                  placeholder="Ex: (11) 98765-4321"
                  value={editingSlot.clientPhone || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, clientPhone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#EFD9CE] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#B06A47]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#82706A] uppercase">Serviço Agendado</label>
                <input
                  type="text"
                  placeholder="Ex: Extensão Fox"
                  value={editingSlot.serviceName || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, serviceName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#EFD9CE] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#B06A47]"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {POPULAR_SERVICES.slice(0, 4).map((srv) => (
                    <button
                      key={srv}
                      type="button"
                      onClick={() => setEditingSlot({ ...editingSlot, serviceName: srv })}
                      className="rounded-full bg-[#F3DFD4] px-2 py-0.5 text-[0.68rem] text-[#8A4F34] hover:bg-[#EBCFC0]"
                    >
                      + {srv}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#82706A] uppercase">Anotações Internas</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Manutenção de 15 dias, primeira sessão..."
                  value={editingSlot.notes || ""}
                  onChange={(e) => setEditingSlot({ ...editingSlot, notes: e.target.value })}
                  className="mt-1 w-full resize-none rounded-xl border border-[#EFD9CE] bg-white p-2.5 text-sm text-[#241A16] outline-none focus:border-[#B06A47]"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#EFD9CE]/60 pt-4">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="rounded-full border border-[#EFD9CE] px-4 py-2 text-xs font-medium text-[#241A16] hover:bg-[#F3DFD4]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-full bg-[#B06A47] px-5 py-2 text-xs font-medium text-white hover:bg-[#8A4F34]"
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
