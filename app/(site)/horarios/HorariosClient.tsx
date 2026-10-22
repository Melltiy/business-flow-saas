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
  { id: "vol-russo", name: "Volume Russo", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 169,99" },
  { id: "vol-egipcio", name: "Volume Egípcio", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 169,99" },
  { id: "vol-brasileiro", name: "Volume Brasileiro", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 159,99" },
  { id: "vol-light", name: "Volume Light", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 149,99" },
  { id: "efeito-rimel", name: "Efeito Rímel", category: "Extensão de Cílios", durationMinutes: 90, durationLabel: "1h30", price: "R$ 149,00" },

  // Sobrancelhas
  { id: "design-henna", name: "Design com Henna", category: "Sobrancelhas", durationMinutes: 30, durationLabel: "30 min", price: "R$ 49,99" },
  { id: "design-sobrancelhas", name: "Design de Sobrancelhas", category: "Sobrancelhas", durationMinutes: 30, durationLabel: "30 min", price: "R$ 29,99" },

  // Tratamentos Faciais
  { id: "limpeza-cravos", name: "Limpeza de Pele com Remoção de Cravos", category: "Tratamentos Faciais", durationMinutes: 60, durationLabel: "1h00", price: "A definir" },
  { id: "apenas-limpeza", name: "Apenas Limpeza de Pele", category: "Tratamentos Faciais", durationMinutes: 60, durationLabel: "1h00", price: "A definir" },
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

  // Link formatado para o WhatsApp:
  const whatsappUrl =
    selectedTime && selectedService
      ? `https://wa.me/${PHONE}?text=${encodeURIComponent(
          `Olá, gostaria de agendar ${selectedService.name} ${formatWeekdayWithPrep(selectedDate)} Dia ${formatDateBR(selectedDate)} às ${selectedTime}, podemos confirmar?`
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
        <p className="mx-auto mt-4 max-w-2xl text-base text-[#73565F] sm:text-lg">
          Selecione uma data no calendário, escolha um horário livre e o serviço desejado para confirmar no WhatsApp.
        </p>
      </div>

      {/* Grid Principal: Calendário na Esquerda + Seleção por Dropdown na Direita */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">

        {/* Coluna da Esquerda: Calendário para Selecionar o Dia */}
        <div className="rounded-3xl border border-[#F1D6DC] bg-white p-6 shadow-sm sm:p-8 lg:col-span-7 self-start">
          
          <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 pb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#241A16]">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <p className="text-xs text-[#8C6E78]">
                Horário do edifício: Seg a Sex: 07h às 22h • Sáb: 07h às 13h
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="grid h-10 w-10 place-items-center rounded-full border border-[#F1D6DC] text-[#241A16] transition-colors hover:bg-[#F9E4E8] hover:text-[#A8445B]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                className="grid h-10 w-10 place-items-center rounded-full border border-[#F1D6DC] text-[#241A16] transition-colors hover:bg-[#F9E4E8] hover:text-[#A8445B]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2 text-center">
            {WEEKDAYS.map((w, idx) => (
              <span key={w} className={`text-xs font-semibold tracking-wider ${idx === 0 ? "text-[#C05C74]/60" : "text-[#8C6E78]"}`}>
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
                      ? "bg-[#C05C74] text-white shadow-md shadow-[#C05C74]/20 scale-105 z-10"
                      : isBlocked
                      ? "cursor-not-allowed text-[#E5BAC5]/50 bg-[#FDFBF9]"
                      : item.isSunday
                      ? "bg-[#FDFBF9] text-[#A8445B]/70 hover:bg-[#F9E4E8]"
                      : "bg-[#FAF0F3] text-[#241A16] hover:bg-[#F9E4E8] hover:text-[#A8445B]"
                  }`}
                >
                  <span>{item.dayNumber}</span>
                  {isToday && !isSelected && (
                    <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#C05C74]" />
                  )}
                  {item.isSunday && (
                    <span className="text-[0.55rem] font-light text-[#E5BAC5]">Dom</span>
                  )}
                </button>
              );
            })}
          </div>

        </div>

        {/* Coluna da Direita: Fluxo Exclusivo de Dropdowns & Confirmação (cresce dinamicamente) */}
        <div className="rounded-3xl border border-[#F1D6DC] bg-[#FAF0F3] p-6 shadow-sm sm:p-8 lg:col-span-5 self-start">
          
          <div>
            <div className="border-b border-[#F1D6DC] pb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A8445B]">
                Horários para
              </span>
              <h3 className="mt-1 font-serif text-xl capitalize text-[#241A16] sm:text-2xl">
                {formatDisplayDate(selectedDate)}
              </h3>
              
              {operatingHours && (
                <p className="mt-1 text-xs text-[#8C6E78]">
                  🕒 {operatingHours}
                </p>
              )}

              {isOpen && (
                <p className="mt-1.5 text-xs text-[#73565F]">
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
              <div className="flex flex-col items-center justify-center py-16 text-[#8C6E78]">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C05C74] border-t-transparent" />
                <p className="mt-3 text-xs">Carregando horários...</p>
              </div>
            ) : slots.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-[#F1D6DC] bg-white/70 p-6 text-center text-[#73565F]">
                <p className="font-serif text-base text-[#241A16]">Estúdio Fechado</p>
                <p className="mt-1 text-xs text-[#8C6E78]">Aos domingos o estúdio não realiza atendimentos. Escolha de segunda a sábado!</p>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                
                {/* 1º DROPDOWN CUSTOMIZADO: ESCOLHA UM HORÁRIO LIVRE */}
                <div className="relative z-30 rounded-2xl bg-white p-4 border border-[#F1D6DC] shadow-2xs" ref={timeDropdownRef}>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A8445B]">
                      1. Escolha um horário livre
                    </label>
                    {selectedTime && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTime("");
                          setSelectedServiceId("");
                        }}
                        className="text-[0.7rem] text-[#8C6E78] hover:text-[#C05C74] underline"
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
                        ? "border-[#C05C74] bg-white ring-2 ring-[#C05C74]/20 shadow-xs"
                        : "border-[#F1D6DC] bg-[#FAF0F3] hover:bg-white hover:border-[#C05C74]/60 text-[#241A16]"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {selectedTime ? (
                        <>
                          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#C05C74] text-[0.65rem] text-white">✓</span>
                          <span className="font-semibold text-[#241A16]">Horário: {selectedTime}</span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[0.68rem] font-medium text-emerald-800">
                            Disponível
                          </span>
                        </>
                      ) : (
                        <span className="text-[#8C6E78]">-- Escolha um horário livre --</span>
                      )}
                    </div>

                    <svg
                      className={`h-4 w-4 text-[#A8445B] transition-transform duration-200 shrink-0 ml-2 ${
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
                    <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#F1D6DC] bg-white shadow-xl animate-fadeIn">
                      <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 bg-[#FAF0F3] px-4 py-2 text-[0.7rem] text-[#8C6E78]">
                        <span>Horários de atendimento</span>
                        <span className="flex items-center gap-1 font-medium text-[#A8445B]">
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
                                  <span className="font-mono text-sm text-[#8C6E78]">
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
                                  <span className="font-mono text-sm line-through text-[#CBB3BA]">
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
                                  ? "bg-[#C05C74] text-white font-semibold shadow-xs"
                                  : isClickable
                                  ? "text-[#241A16] hover:bg-[#F9E4E8] hover:text-[#A8445B]"
                                  : "cursor-not-allowed bg-[#FAF7F5] opacity-60"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className={`font-mono text-sm ${isSelected ? "text-white font-bold" : isClickable ? "text-[#241A16]" : "line-through text-[#CBB3BA]"}`}>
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
                  <div className="relative z-20 rounded-2xl bg-white p-4 border border-[#F1D6DC] shadow-2xs animate-fadeIn" ref={serviceDropdownRef}>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#A8445B]">
                        2. Selecione o serviço que deseja realizar
                      </label>
                      {selectedService && (
                        <button
                          type="button"
                          onClick={() => setSelectedServiceId("")}
                          className="text-[0.7rem] text-[#8C6E78] hover:text-[#C05C74] underline"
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
                          ? "border-[#C05C74] bg-white ring-2 ring-[#C05C74]/20 shadow-xs"
                          : "border-[#F1D6DC] bg-[#FAF0F3] hover:bg-white hover:border-[#C05C74]/60 text-[#241A16]"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {selectedService ? (
                          <>
                            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#C05C74] text-[0.65rem] text-white">✓</span>
                            <span className="font-semibold text-[#241A16] truncate">{selectedService.name}</span>
                            <span className="rounded-full bg-[#F9E4E8] px-2 py-0.5 text-[0.68rem] font-medium text-[#A8445B]">
                              {selectedService.durationLabel}
                            </span>
                          </>
                        ) : (
                          <span className="text-[#8C6E78]">-- Selecione o serviço --</span>
                        )}
                      </div>

                      <svg
                        className={`h-4 w-4 text-[#A8445B] transition-transform duration-200 shrink-0 ml-2 ${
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
                      <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#F1D6DC] bg-white shadow-xl animate-fadeIn">
                        <div className="flex items-center justify-between border-b border-[#F1D6DC]/60 bg-[#FAF0F3] px-4 py-2 text-[0.7rem] text-[#8C6E78]">
                          <span>{STUDIO_SERVICES.length} Serviços no catálogo</span>
                          <span className="flex items-center gap-1 font-medium text-[#A8445B]">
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
                                <div className="rounded-lg bg-[#FAF0F3] px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-wider text-[#A8445B]">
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
                                            ? "bg-[#C05C74] text-white font-semibold shadow-xs"
                                            : "text-[#241A16] hover:bg-[#F9E4E8] hover:text-[#A8445B]"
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
                                              : "bg-[#F9E4E8] text-[#A8445B] border border-[#F1D6DC]"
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
                  <div className="rounded-2xl border border-[#C05C74]/40 bg-white p-5 shadow-sm animate-fadeIn">
                    <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#A8445B]">
                      Resumo da sua solicitação
                    </span>

                    <p className="mt-2 text-sm text-[#241A16] leading-relaxed">
                      Você quer marcar um horário para as <strong>{selectedTime}</strong> para fazer{" "}
                      <strong>{selectedService.name}</strong>?
                    </p>

                    <div className="mt-3.5 rounded-xl bg-[#FAF0F3] p-3.5 border border-[#F1D6DC]">
                      <div className="flex items-center justify-between text-xs text-[#73565F]">
                        <span>🕒 <strong>Início:</strong> {selectedTime}</span>
                        <span>🏁 <strong>Término previsto:</strong> {endTime}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs border-t border-[#F1D6DC]/70 pt-2 text-[#8C6E78]">
                        <span>⏳ Duração estimada: <strong>{selectedService.durationLabel}</strong></span>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>

          {/* Botão de Agendamento pelo WhatsApp */}
          <div className="mt-5 border-t border-[#F1D6DC] pt-4">
            {selectedTime && selectedService ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C05C74] px-6 py-4 text-center font-medium text-[#FFF6F0] shadow-lg shadow-[#C05C74]/20 transition-all hover:bg-[#A8445B] hover:shadow-xl hover:-translate-y-0.5"
              >
                <span>Sim, finalizar atendimento</span>
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </a>
            ) : (
              <div className="rounded-2xl bg-white/60 p-4 text-center text-xs text-[#8C6E78]">
                {!selectedTime
                  ? "Escolha um horário livre no menu acima para começar."
                  : "Agora selecione o serviço desejado para liberar o botão de agendamento."}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
