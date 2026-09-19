/**
 * Utilitários de data e hora com fuso horário oficial de São Paulo (America/Sao_Paulo).
 */

export const STUDIO_TIMEZONE = "America/Sao_Paulo";

export interface SaoPauloDateTime {
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm
}

/**
 * Retorna a data e o horário atual no fuso horário de São Paulo.
 * Funciona de maneira uniforme no Servidor (Node.js) e no Cliente (Navegador).
 */
export function getSaoPauloNow(date: Date = new Date()): SaoPauloDateTime {
  const formatter = new Intl.DateTimeFormat("pt-BR", {
    timeZone: STUDIO_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || "";

  const year = getPart("year");
  const month = getPart("month");
  const day = getPart("day");
  let hour = getPart("hour");
  const minute = getPart("minute");

  // Normalização caso algum ambiente formate meia-noite como "24"
  if (hour === "24") {
    hour = "00";
  }

  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}`,
  };
}

/**
 * Verifica se um slot de horário está no passado.
 *
 * Regra estrita de fronteira:
 * - Em datas anteriores a hoje: SEMPRE passado.
 * - Em datas posteriores a hoje: NUNCA passado.
 * - Na data de hoje:
 *   - No minuto exato do horário (ex: 14:30 às 14:30), ainda NÃO é passado (retorna false).
 *   - Apenas a partir do minuto seguinte (ex: 14:30 às 14:31) é considerado passado (retorna true).
 *   - Comparação: slotTime < now.timeStr
 */
export function isSlotInPast(
  slotTime: string,
  selectedDate: string,
  now: SaoPauloDateTime = getSaoPauloNow()
): boolean {
  if (selectedDate < now.dateStr) {
    return true;
  }
  if (selectedDate > now.dateStr) {
    return false;
  }
  return slotTime < now.timeStr;
}

/**
 * Retorna a data inicial recomendada no fuso de São Paulo.
 * Se hoje for domingo (dia que o estúdio fecha), avança para segunda-feira.
 */
export function getInitialDateStringSaoPaulo(now: Date = new Date()): string {
  const { dateStr } = getSaoPauloNow(now);
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  // getUTCDay() correspondente à data em São Paulo
  if (d.getUTCDay() === 0) {
    d.setUTCDate(d.getUTCDate() + 1);
  }

  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dt = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dt}`;
}
