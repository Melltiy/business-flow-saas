"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { fetchPublicDaySchedule } from "./actions";
import { PublicSlot } from "@/lib/db-schedule";
import { getSaoPauloNow, isSlotInPast, SaoPauloDateTime } from "@/lib/date-utils";
import { aviso } from "@/lib/alerts";

const PHONE = "5511952031075";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

interface StudioService {
  id: string;
  name: string;
  category: "Extensão de Cílios" | "Sobrancelhas" | "Tratamentos Faciais";
  durationMinutes: number;
  durationLabel: string;
  price: string;
}

const STUDIO_SERVICES: StudioService[] = [
  // Cílios
  { id: "fox", name: "Extensão Fox", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 189,99" },
  { id: "kim", name: "Extensão Kim Kardashian", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 179,99" },
  { id: "vol-russo", name: "Volume Russo", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 169,99" },
  { id: "vol-brasileiro", name: "Volume Brasileiro", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 159,99" },
  { id: "vol-egipcio", name: "Volume Egípcio", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 169,99" },
  { id: "vol-light", name: "Volume Light", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 149,99" },
  { id: "efeito-rimel", name: "Efeito Rímel", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 149,00" },
  { id: "cilios-custom", name: "Cílios Personalizados", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "A consultar" },
  { id: "manutencao", name: "Manutenção de Cílios", category: "Extensão de Cílios", durationMinutes: 60, durationLabel: "1h00", price: "R$ 99,99" },
  { id: "remocao", name: "Remoção de Extensão", category: "Extensão de Cílios", durationMinutes: 30, durationLabel: "30 min", price: "R$ 20,00" },

  // Sobrancelhas
  { id: "brow-lamination", name: "Brow Lamination", category: "Sobrancelhas", durationMinutes: 60, durationLabel: "1h00", price: "R$ 99,99" },
  { id: "design-henna", name: "Design com Henna", category: "Sobrancelhas", durationMinutes: 30, durationLabel: "30 min", price: "R$ 49,99" },
  { id: "design-sobrancelhas", name: "Design de Sobrancelhas", category: "Sobrancelhas", durationMinutes: 30, durationLabel: "30 min", price: "R$ 29,99" },

  // Tratamentos Faciais
  { id: "hydra-gloss", name: "Hydra Gloss", category: "Tratamentos Faciais", durationMinutes: 90, durationLabel: "1h30", price: "R$ 150,00" },
  { id: "limpeza-completa", name: "Limpeza de Pele Completa", category: "Tratamentos Faciais", durationMinutes: 60, durationLabel: "1h00", price: "A consultar" },
  { id: "limpeza-dermaplaning", name: "Limpeza de Pele com Dermaplaning", category: "Tratamentos Faciais", durationMinutes: 60, durationLabel: "1h00", price: "A consultar" },
  { id: "limpeza-cravos", name: "Limpeza de Pele com Remoção de Cravos", category: "Tratamentos Faciais", durationMinutes: 60, durationLabel: "1h00", price: "A consultar" },
];

function toDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

function formatDateBR(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  return `${day}/${month}/${year}`;
}

function formatWeekdayWithPrep(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const dayOfWeek = date.getDay();
  const weekday = date.toLocaleDateString("pt-BR", { weekday: "long" });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const prep = dayOfWeek === 0 || dayOfWeek === 6 ? "no" : "na";
  return `${prep} ${capitalized}`;
}

function calculateEndTime(startTime: string, durationMinutes: number): string {
  const [h, m] = startTime.split(":").map(Number);
  const totalMins = h * 60 + m + durationMinutes;
  const endH = Math.floor(totalMins / 60);
  const endM = totalMins % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
}

function getClosingTimeForDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.getDay() === 6 ? "13:00" : "22:00";
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function HorariosClient({
  initialDate,
  initialSlots,
  initialIsOpen,
  initialOperatingHours,
}: {
  initialDate: string;
  initialSlots: PublicSlot[];
  initialIsOpen: boolean;
  initialOperatingHours?: string;
}) {
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [slots, setSlots] = useState<PublicSlot[]>(initialSlots);
  const [isOpen, setIsOpen] = useState<boolean>(initialIsOpen);
  const [operatingHours, setOperatingHours] = useState<string>(initialOperatingHours || "");
  const [isPending, startTransition] = useTransition();

  // Seleções do Usuário
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");

  // Estados dos Dropdowns Customizados
  const [isTimeDropdownOpen, setIsTimeDropdownOpen] = useState<boolean>(false);
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState<boolean>(false);
  const timeDropdownRef = useRef<HTMLDivElement>(null);
  const serviceDropdownRef = useRef<HTMLDivElement>(null);

  // Fecha dropdowns ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (timeDropdownRef.current && !timeDropdownRef.current.contains(event.target as Node)) {
        setIsTimeDropdownOpen(false);
      }
      if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(event.target as Node)) {
        setIsServiceDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Relógio reativo no fuso horário oficial de São Paulo
  const [saoPauloNow, setSaoPauloNow] = useState<SaoPauloDateTime>(() => getSaoPauloNow());

  useEffect(() => {
    const updateTime = () => {
      setSaoPauloNow(getSaoPauloNow());
    };

    // Atualiza periodicamente para reagir a viradas de minuto/hora
    const timer = setInterval(updateTime, 30000);

    // Atualiza imediatamente quando a cliente volta para a aba ou foca na janela
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updateTime();
      }
    };
    window.addEventListener("focus", updateTime);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", updateTime);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Se a cliente selecionou um horário e ele expirou enquanto estava na tela, limpa e avisa
  useEffect(() => {
    if (selectedTime && isSlotInPast(selectedTime, selectedDate, saoPauloNow)) {
      const expired = selectedTime;
      setSelectedTime("");
      setSelectedServiceId("");
      aviso(`O horário das ${expired} expirou. Escolha outro horário.`);
    }
  }, [saoPauloNow, selectedTime, selectedDate]);

  // Mês e ano de exibição no calendário
  const [currentYear, setCurrentYear] = useState<number>(() => Number(initialDate.split("-")[0]));
  const [currentMonth, setCurrentMonth] = useState<number>(() => Number(initialDate.split("-")[1]) - 1);

  // Troca de Data
  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSelectedTime("");
    setSelectedServiceId("");
    setIsTimeDropdownOpen(false);
    setIsServiceDropdownOpen(false);

    startTransition(async () => {
      const res = await fetchPublicDaySchedule(dateStr);
      setSlots(res.slots);
      setIsOpen(res.isOpen);
      setOperatingHours(res.operatingHours || "");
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

  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const calendarDays: Array<{ dateStr: string; dayNumber: number; isCurrentMonth: boolean; isSunday: boolean; isPast: boolean }> = [];

  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push({
      dateStr: `empty-${i}`,
      dayNumber: 0,
      isCurrentMonth: false,
      isSunday: false,
      isPast: true,
    });
  }

  const todayStr = saoPauloNow.dateStr;

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dateObj = new Date(currentYear, currentMonth, day);
    const isSunday = dateObj.getDay() === 0;
    const isPast = dStr < todayStr;

    calendarDays.push({
      dateStr: dStr,
      dayNumber: day,
      isCurrentMonth: true,
      isSunday,
      isPast,
    });
  }

  // Serviço Selecionado e Cálculos de Horário
  const selectedService = STUDIO_SERVICES.find((s) => s.id === selectedServiceId);
  const endTime = selectedTime && selectedService ? calculateEndTime(selectedTime, selectedService.durationMinutes) : "";

  // Link formatado para o WhatsApp conforme pedido:
  // "Olá Flávia, vim da plataforma e gostaria de marcar {serviço} na {Quinta-feira} Dia {17/09/2026} ás {horário}, podemos confirmar?"
  const whatsappUrl =
    selectedTime && selectedService
      ? `https://wa.me/${PHONE}?text=${encodeURIComponent(
          `Olá Flávia, vim da plataforma e gostaria de marcar ${selectedService.name} ${formatWeekdayWithPrep(selectedDate)} Dia ${formatDateBR(selectedDate)} ás ${selectedTime}, podemos confirmar?`
        )}`
      : "#";

  const closingTime = getClosingTimeForDate(selectedDate);
  const availableCount = slots.filter(
    (s) => s.available && s.time !== closingTime && !isSlotInPast(s.time, selectedDate, saoPauloNow)
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-16">
      
      {/* Título & Descrição */}
      <div className="mb-10 text-center">
        <h1 className="font-serif text-3xl text-[#241A16] sm:text-4xl md:text-5xl">
          Consulte os Horários Disponíveis
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-[#6A574E] sm:text-lg">
          Selecione uma data no calendário, escolha um horário livre e o serviço desejado para confirmar no WhatsApp.
        </p>
      </div>

      {/* Grid Principal: Calendário na Esquerda + Seleção por Dropdown na Direita */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">

        {/* Coluna da Esquerda: Calendário para Selecionar o Dia */}
        <div className="rounded-3xl border border-[#EFD9CE] bg-white p-6 shadow-sm sm:p-8 lg:col-span-7 self-start">
          
          <div className="flex items-center justify-between border-b border-[#EFD9CE]/60 pb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#241A16]">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <p className="text-xs text-[#82706A]">
                Horário do edifício: Seg a Sex: 07h às 22h • Sáb: 07h às 13h
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="grid h-10 w-10 place-items-center rounded-full border border-[#EFD9CE] text-[#241A16] transition-colors hover:bg-[#F3DFD4] hover:text-[#8A4F34]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                className="grid h-10 w-10 place-items-center rounded-full border border-[#EFD9CE] text-[#241A16] transition-colors hover:bg-[#F3DFD4] hover:text-[#8A4F34]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2 text-center">
            {WEEKDAYS.map((w, idx) => (
              <span key={w} className={`text-xs font-semibold tracking-wider ${idx === 0 ? "text-[#B06A47]/60" : "text-[#82706A]"}`}>
                {w}
              </span>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-7 gap-2">
            {calendarDays.map((item, idx) => {
              if (!item.isCurrentMonth) {
                return <div key={`empty-${idx}`} className="h-11 sm:h-12" />;
              }

              const isSelected = item.dateStr === selectedDate;
              const isToday = item.dateStr === todayStr;
              const isBlocked = item.isPast;

              return (
                <button
                  key={item.dateStr}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => handleSelectDate(item.dateStr)}
                  className={`relative flex h-11 sm:h-12 flex-col items-center justify-center rounded-2xl text-sm font-medium transition-all duration-200 ${
                    isSelected
                      ? "bg-[#B06A47] text-white shadow-md shadow-[#B06A47]/20 scale-105 z-10"
                      : isBlocked
                      ? "cursor-not-allowed text-[#D6BCAC]/50 bg-[#FDFBF9]"
                      : item.isSunday
                      ? "bg-[#FDFBF9] text-[#8A4F34]/70 hover:bg-[#F3DFD4]"
                      : "bg-[#FBF7F4] text-[#241A16] hover:bg-[#F3DFD4] hover:text-[#8A4F34]"
                  }`}
                >
                  <span>{item.dayNumber}</span>
                  {isToday && !isSelected && (
                    <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#B06A47]" />
                  )}
                  {item.isSunday && (
                    <span className="text-[0.55rem] font-light text-[#D6BCAC]">Dom</span>
                  )}
                </button>
              );
            })}
          </div>

        </div>

        {/* Coluna da Direita: Fluxo Exclusivo de Dropdowns & Confirmação (cresce dinamicamente) */}
        <div className="rounded-3xl border border-[#EFD9CE] bg-[#FBF1EC] p-6 shadow-sm sm:p-8 lg:col-span-5 self-start">
          
          <div>
            <div className="border-b border-[#EFD9CE] pb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8A4F34]">
                Horários para
              </span>
              <h3 className="mt-1 font-serif text-xl capitalize text-[#241A16] sm:text-2xl">
                {formatDisplayDate(selectedDate)}
              </h3>
              
              {operatingHours && (
                <p className="mt-1 text-xs text-[#82706A]">
                  🕒 {operatingHours}
                </p>
              )}

              {isOpen && (
                <p className="mt-1.5 text-xs text-[#6A574E]">
                  {availableCount > 0 ? (
                    <span className="font-medium text-emerald-700">
                      ✓ {availableCount} {availableCount === 1 ? "horário livre" : "horários livres"} para este dia
                    </span>
                  ) : (
                    <span className="font-medium text-red-700">Todos os horários deste dia estão ocupados.</span>
                  )}
                </p>
              )}
            </div>

            {isPending ? (
              <div className="flex flex-col items-center justify-center py-16 text-[#82706A]">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#B06A47] border-t-transparent" />
                <p className="mt-3 text-xs">Carregando horários...</p>
              </div>
            ) : slots.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-[#EFD9CE] bg-white/70 p-6 text-center text-[#6A574E]">
                <p className="font-serif text-base text-[#241A16]">Estúdio Fechado</p>
                <p className="mt-1 text-xs text-[#82706A]">Aos domingos o estúdio não realiza atendimentos. Escolha de segunda a sábado!</p>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                
                {/* 1º DROPDOWN CUSTOMIZADO: ESCOLHA UM HORÁRIO LIVRE */}
                <div className="relative z-30 rounded-2xl bg-white p-4 border border-[#EFD9CE] shadow-2xs" ref={timeDropdownRef}>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A4F34]">
                      1. Escolha um horário livre
                    </label>
                    {selectedTime && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTime("");
                          setSelectedServiceId("");
                        }}
                        className="text-[0.7rem] text-[#82706A] hover:text-[#B06A47] underline"
                      >
                        Limpar
                      </button>
                    )}
                  </div>

                  {/* Botão de Disparo do Dropdown de Horário */}
                  <button
                    type="button"
                    onClick={() => {
                      setSaoPauloNow(getSaoPauloNow());
                      setIsTimeDropdownOpen((prev) => !prev);
                      setIsServiceDropdownOpen(false);
                    }}
                    className={`mt-2.5 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                      isTimeDropdownOpen
                        ? "border-[#B06A47] bg-white ring-2 ring-[#B06A47]/20 shadow-xs"
                        : "border-[#EFD9CE] bg-[#FBF7F4] hover:bg-white hover:border-[#B06A47]/60 text-[#241A16]"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {selectedTime ? (
                        <>
                          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#B06A47] text-[0.65rem] text-white">✓</span>
                          <span className="font-semibold text-[#241A16]">Horário: {selectedTime}</span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[0.68rem] font-medium text-emerald-800">
                            Disponível
                          </span>
                        </>
                      ) : (
                        <span className="text-[#82706A]">-- Escolha um horário livre --</span>
                      )}
                    </div>

                    <svg
                      className={`h-4 w-4 text-[#8A4F34] transition-transform duration-200 shrink-0 ml-2 ${
                        isTimeDropdownOpen ? "rotate-180" : ""
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>

                  {/* Menu Dropdown - Abre para BAIXO com rolagem progressiva elegante */}
                  {isTimeDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#EFD9CE] bg-white shadow-xl animate-fadeIn">
                      <div className="flex items-center justify-between border-b border-[#EFD9CE]/60 bg-[#FBF7F4] px-4 py-2 text-[0.7rem] text-[#82706A]">
                        <span>Horários de atendimento</span>
                        <span className="flex items-center gap-1 font-medium text-[#8A4F34]">
                          <span>Role para baixo</span>
                          <span>↓</span>
                        </span>
                      </div>

                      <div className="custom-scrollbar max-h-56 overflow-y-auto p-2 space-y-1.5">
                        {slots.map((slot) => {
                          const isSelected = selectedTime === slot.time;
                          const isClosingSlot = slot.time === closingTime;
                          const isPastSlot = isSlotInPast(slot.time, selectedDate, saoPauloNow);
                          const isClickable = slot.available && !isClosingSlot && !isPastSlot;

                          if (isClosingSlot && slot.available) {
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={true}
                                className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all text-left cursor-not-allowed bg-[#FAF7F5] opacity-75"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm text-[#82706A]">
                                    {slot.time}
                                  </span>
                                </div>
                                <span className="rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-[0.68rem] font-medium text-amber-800">
                                  Fechamento do prédio
                                </span>
                              </button>
                            );
                          }

                          if (isPastSlot) {
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={true}
                                className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all text-left cursor-not-allowed bg-[#FAF7F5] opacity-60"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm line-through text-[#B5A8A0]">
                                    {slot.time}
                                  </span>
                                </div>
                                {/* SEM o texto 'Indisponível' ao lado — só o risco */}
                              </button>
                            );
                          }

                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!isClickable}
                              onClick={() => {
                                if (isClickable) {
                                  setSelectedTime(slot.time);
                                  setIsTimeDropdownOpen(false);
                                  // Se o serviço previamente selecionado ultrapassar o fechamento a partir deste novo horário, desmarcar
                                  if (selectedService) {
                                    const serviceEndMins = timeToMinutes(slot.time) + selectedService.durationMinutes;
                                    if (serviceEndMins > timeToMinutes(closingTime)) {
                                      setSelectedServiceId("");
                                    }
                                  }
                                }
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all text-left ${
                                isSelected
                                  ? "bg-[#B06A47] text-white font-semibold shadow-xs"
                                  : isClickable
                                  ? "text-[#241A16] hover:bg-[#F3DFD4] hover:text-[#8A4F34]"
                                  : "cursor-not-allowed bg-[#FAF7F5] opacity-60"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className={`font-mono text-sm ${isSelected ? "text-white font-bold" : isClickable ? "text-[#241A16]" : "line-through text-[#B5A8A0]"}`}>
                                  {slot.time}
                                </span>
                              </div>

                              {isClickable ? (
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-medium transition-colors ${
                                    isSelected
                                      ? "bg-white/20 text-white"
                                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  }`}
                                >
                                  {isSelected ? "Selecionado" : "Disponível"}
                                </span>
                              ) : (
                                <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[0.68rem] font-medium text-red-600">
                                  Indisponível
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2º DROPDOWN CUSTOMIZADO: SELECIONE O SERVIÇO */}
                {selectedTime && (
                  <div className="relative z-20 rounded-2xl bg-white p-4 border border-[#EFD9CE] shadow-2xs animate-fadeIn" ref={serviceDropdownRef}>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#8A4F34]">
                        2. Selecione o serviço que deseja realizar
                      </label>
                      {selectedService && (
                        <button
                          type="button"
                          onClick={() => setSelectedServiceId("")}
                          className="text-[0.7rem] text-[#82706A] hover:text-[#B06A47] underline"
                        >
                          Trocar
                        </button>
                      )}
                    </div>

                    {/* Botão de Disparo do Dropdown de Serviços */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsServiceDropdownOpen((prev) => !prev);
                        setIsTimeDropdownOpen(false);
                      }}
                      className={`mt-2.5 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                        isServiceDropdownOpen
                          ? "border-[#B06A47] bg-white ring-2 ring-[#B06A47]/20 shadow-xs"
                          : "border-[#EFD9CE] bg-[#FBF7F4] hover:bg-white hover:border-[#B06A47]/60 text-[#241A16]"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {selectedService ? (
                          <>
                            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#B06A47] text-[0.65rem] text-white">✓</span>
                            <span className="font-semibold text-[#241A16] truncate">{selectedService.name}</span>
                            <span className="rounded-full bg-[#F3DFD4] px-2 py-0.5 text-[0.68rem] font-medium text-[#8A4F34]">
                              {selectedService.durationLabel}
                            </span>
                          </>
                        ) : (
                          <span className="text-[#82706A]">-- Selecione o serviço --</span>
                        )}
                      </div>

                      <svg
                        className={`h-4 w-4 text-[#8A4F34] transition-transform duration-200 shrink-0 ml-2 ${
                          isServiceDropdownOpen ? "rotate-180" : ""
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>

                    {/* Menu Dropdown de Serviços - Abre para BAIXO com rolagem suave */}
                    {isServiceDropdownOpen && (
                      <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#EFD9CE] bg-white shadow-xl animate-fadeIn">
                        <div className="flex items-center justify-between border-b border-[#EFD9CE]/60 bg-[#FBF7F4] px-4 py-2 text-[0.7rem] text-[#82706A]">
                          <span>{STUDIO_SERVICES.length} Serviços no catálogo</span>
                          <span className="flex items-center gap-1 font-medium text-[#8A4F34]">
                            <span>Role para baixo</span>
                            <span>↓</span>
                          </span>
                        </div>

                        <div className="custom-scrollbar max-h-64 overflow-y-auto p-2 space-y-3">
                          {(["Extensão de Cílios", "Sobrancelhas", "Tratamentos Faciais"] as const).map((category) => {
                            const catServices = STUDIO_SERVICES.filter((s) => s.category === category);
                            if (catServices.length === 0) return null;

                            return (
                              <div key={category} className="space-y-1.5 pt-1 first:pt-0">
                                {/* Título de Categoria em fluxo normal (SEM sticky para não sobrepor nenhum item) */}
                                <div className="rounded-lg bg-[#FBF1EC] px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-wider text-[#8A4F34]">
                                  {category}
                                </div>

                                <div className="space-y-1">
                                  {catServices.map((srv) => {
                                    const isSelected = selectedServiceId === srv.id;
                                    const serviceEndMins = selectedTime ? timeToMinutes(selectedTime) + srv.durationMinutes : 0;
                                    const closingMins = timeToMinutes(closingTime);
                                    const exceedsClosing = selectedTime ? serviceEndMins > closingMins : false;

                                    if (exceedsClosing) {
                                      return (
                                        <button
                                          key={srv.id}
                                          type="button"
                                          disabled={true}
                                          title={`Este procedimento dura ${srv.durationLabel} e ultrapassaria o horário de fechamento do edifício (${closingTime}).`}
                                          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all text-left cursor-not-allowed bg-gray-50/80 opacity-50"
                                        >
                                          <span className="font-medium text-xs sm:text-sm pr-2 text-gray-400 line-through">
                                            {srv.name}
                                          </span>
                                          <span className="shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-medium bg-gray-100 text-gray-500 border border-gray-200">
                                            Ultrapassa {closingTime} ({srv.durationLabel})
                                          </span>
                                        </button>
                                      );
                                    }

                                    return (
                                      <button
                                        key={srv.id}
                                        type="button"
                                        onClick={() => {
                                          setSelectedServiceId(srv.id);
                                          setIsServiceDropdownOpen(false);
                                        }}
                                        className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all text-left ${
                                          isSelected
                                            ? "bg-[#B06A47] text-white font-semibold shadow-xs"
                                            : "text-[#241A16] hover:bg-[#F3DFD4] hover:text-[#8A4F34]"
                                        }`}
                                      >
                                        <span className="font-medium text-xs sm:text-sm pr-2">
                                          {srv.name}
                                        </span>

                                        {/* Duração no lugar do valor */}
                                        <span
                                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                                            isSelected
                                              ? "bg-white/20 text-white"
                                              : "bg-[#F3DFD4] text-[#8A4F34] border border-[#EFD9CE]"
                                          }`}
                                        >
                                          {srv.durationLabel}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. RESUMO CONTEXTUAL & DESCRIÇÃO BREVE (COM HORÁRIO DE INÍCIO E TÉRMINO) */}
                {selectedTime && selectedService && (
                  <div className="rounded-2xl border border-[#B06A47]/40 bg-white p-5 shadow-sm animate-fadeIn">
                    <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#8A4F34]">
                      Resumo da sua solicitação
                    </span>

                    <p className="mt-2 text-sm text-[#241A16] leading-relaxed">
                      Você quer marcar um horário para as <strong>{selectedTime}</strong> para fazer{" "}
                      <strong>{selectedService.name}</strong>?
                    </p>

                    <div className="mt-3.5 rounded-xl bg-[#FBF1EC] p-3.5 border border-[#EFD9CE]">
                      <div className="flex items-center justify-between text-xs text-[#6A574E]">
                        <span>🕒 <strong>Início:</strong> {selectedTime}</span>
                        <span>🏁 <strong>Término previsto:</strong> {endTime}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs border-t border-[#EFD9CE]/70 pt-2 text-[#82706A]">
                        <span>⏳ Duração estimada: <strong>{selectedService.durationLabel}</strong></span>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>

          {/* Botão de Agendamento pelo WhatsApp */}
          <div className="mt-5 border-t border-[#EFD9CE] pt-4">
            {selectedTime && selectedService ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B06A47] px-6 py-4 text-center font-medium text-[#FFF6F0] shadow-lg shadow-[#B06A47]/20 transition-all hover:bg-[#8A4F34] hover:shadow-xl hover:-translate-y-0.5"
              >
                <span>Sim, finalizar atendimento</span>
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </a>
            ) : (
              <div className="rounded-2xl bg-white/60 p-4 text-center text-xs text-[#82706A]">
                {!selectedTime
                  ? "Escolha um horário livre no menu acima para começar."
                  : "Agora selecione o serviço desejado para liberar o botão de agendamento."}
              </div>
            )}

            <p className="mt-3 text-center text-[0.72rem] text-[#82706A]">
              📍 Av. Ipiranga, 877 — República (a 5 min do Metrô República)
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
