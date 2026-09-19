/**
 * Funções puras para manipulação de intervalos de atendimento e grade de horários.
 * Regra fundamental: Um atendimento de S até E ocupa os slots T tais que S <= T <= E.
 * O slot do horário final (E) TAMBÉM é ocupado (indisponível / riscado).
 */

export interface BusyInterval {
  startTime: string; // Formato "HH:mm" ou "HH:mm:ss"
  endTime: string;   // Formato "HH:mm" ou "HH:mm:ss"
}

export interface PublicComputedSlot {
  time: string;
  available: boolean;
}

/**
 * Normaliza qualquer string de horário (ex: "18:00:00" ou "18:0") para o padrão estrito "HH:mm".
 */
export function normalizeTimeStr(t: string): string {
  if (!t) return "";
  const parts = t.trim().split(":");
  const h = parts[0] ? parts[0].padStart(2, "0") : "00";
  const m = parts[1] ? parts[1].padStart(2, "0") : "00";
  return `${h}:${m}`;
}

/**
 * Converte "HH:mm" para minutos totais desde a meia-noite (00:00).
 */
export function timeToMinutes(t: string): number {
  const norm = normalizeTimeStr(t);
  const [h, m] = norm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Converte minutos totais de volta para o formato "HH:mm".
 */
export function minutesToTime(totalMins: number): string {
  const h = String(Math.floor(totalMins / 60)).padStart(2, "0");
  const min = String(totalMins % 60).padStart(2, "0");
  return `${h}:${min}`;
}

/**
 * Verifica se um slot pontual T está ocupado por um atendimento no intervalo [S, E].
 * Regra: S <= T <= E
 */
export function isTimeInInterval(slotTime: string, startTime: string, endTime: string): boolean {
  const t = timeToMinutes(slotTime);
  const s = timeToMinutes(startTime);
  const e = timeToMinutes(endTime);
  return t >= s && t <= e;
}

/**
 * Gera a lista de slots de 30 em 30 minutos ocupados por um intervalo [startTime, endTime].
 * Exemplo: 18:00 até 19:30 -> ["18:00", "18:30", "19:00", "19:30"] (19:30 também fica bloqueado)
 */
export function getSlotsInInterval(startTime: string, endTime: string): string[] {
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);
  const slots: string[] = [];

  for (let current = startMins; current <= endMins; current += 30) {
    slots.push(minutesToTime(current));
  }

  return slots;
}

/**
 * Função Pura: Calcula a disponibilidade pública a partir da grade do edifício
 * e dos intervalos ocupados retornados pela view public_busy.
 * 
 * SEGURANÇA: Não consome nem expõe dados de cliente.
 */
export function computePublicSlots(
  buildingSlots: string[],
  busyIntervals: BusyInterval[]
): PublicComputedSlot[] {
  return buildingSlots.map((slotTime) => {
    const isBusy = busyIntervals.some((interval) =>
      isTimeInInterval(slotTime, interval.startTime, interval.endTime)
    );
    return {
      time: slotTime,
      available: !isBusy,
    };
  });
}

/**
 * Grade de 30 em 30 minutos respeitando o horário de funcionamento do edifício:
 * Segunda a Sexta: 07:00 às 22:00 (slots: 07:00 até 22:00)
 * Sábado: 07:00 às 13:00 (slots: 07:00 até 13:00)
 * Domingo: Fechado por padrão
 */
export function getBuildingSlotsForDate(dateStr: string): { slots: string[]; operatingHours: string } {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const dayOfWeek = date.getDay(); // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado

  if (dayOfWeek === 0) {
    return { slots: [], operatingHours: "Fechado aos domingos" };
  }

  if (dayOfWeek === 6) {
    // Sábado: 7h às 13h (de 30 em 30 min, incluindo o slot de término 13:00)
    const satSlots = [
      "07:00", "07:30", "08:00", "08:30", "09:00", "09:30",
      "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
      "13:00"
    ];
    return { slots: satSlots, operatingHours: "Sábado: das 7h às 13h" };
  }

  // Segunda a Sexta: 7h às 22h (de 30 em 30 min, incluindo o slot de término 22:00)
  const weekSlots: string[] = [];
  for (let h = 7; h < 22; h++) {
    const hh = String(h).padStart(2, "0");
    weekSlots.push(`${hh}:00`);
    weekSlots.push(`${hh}:30`);
  }
  weekSlots.push("22:00");
  return { slots: weekSlots, operatingHours: "Segunda a Sexta: das 7h às 22h" };
}
