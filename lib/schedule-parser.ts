import { minutesToTime } from "./schedule-intervals";

/**
 * Parser de Linguagem Natural & Contexto Inteligente para a Flávia
 * 
 * Entende intenções completas:
 * 1. "Vou atender uma pessoa das 9:00 até as 10:00" -> Ocupado das 09:00 às 10:00 (1h)
 * 2. "Vou estar livre das 14h às 17h" -> Cria horários disponíveis
 * 3. "Amanhã atendo a Carla às 8h30 com volume russo" -> Ocupado (Cliente: Carla, Serviço: Volume Russo)
 * 4. "Não vou atender quinta-feira" -> Bloqueia o dia
 */

export interface ParsedSlotItem {
  time: string; // HH:mm
  status: "available" | "booked";
  clientName?: string;
  serviceName?: string;
  notes?: string;
  durationLabel?: string;
}

export interface ParsedDayPlan {
  date: string; // YYYY-MM-DD
  dayLabel: string; // Ex: "Segunda-feira (22/09)"
  items: ParsedSlotItem[];
}

export interface ProposedAppointment {
  date: string; // YYYY-MM-DD
  dayLabel: string; // Ex: "Quarta-feira (30/09)"
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  clientName: string;
  serviceName: string;
  status: "booked" | "blocked";
  notes?: string;
}

const WEEKDAY_INDEX_MAP: Record<string, number> = {
  domingo: 0,
  dom: 0,
  segunda: 1,
  seg: 1,
  "segunda-feira": 1,
  terca: 2,
  terça: 2,
  ter: 2,
  "terca-feira": 2,
  "terça-feira": 2,
  quarta: 3,
  qua: 3,
  "quarta-feira": 3,
  quinta: 4,
  qui: 4,
  "quinta-feira": 4,
  sexta: 5,
  sex: 5,
  "sexta-feira": 5,
  sabado: 6,
  sábado: 6,
  sab: 6,
};

const KNOWN_SERVICES = [
  "volume russo",
  "volume brasileiro",
  "volume egípcio",
  "volume light",
  "fox",
  "kim kardashian",
  "efeito rímel",
  "brow lamination",
  "henna",
  "design",
  "hydra gloss",
  "limpeza de pele",
  "manutenção",
];

const STOP_WORDS = new Set([
  "na", "no", "em", "para", "pra", "com", "de", "do", "da", "dos", "das",
  "que", "e", "ou", "as", "às", "a", "o", "dia", "dias", "à", "ao",
  "segunda", "terca", "terça", "quarta", "quinta", "sexta", "sabado", "sábado", "domingo",
  "hoje", "amanha", "amanhã", "ontem", "uma", "um", "alguem", "alguém", "pessoa", "cliente",
  "horas", "hora", "horário", "horario"
]);

function formatIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeTime(raw: string): string {
  const clean = raw.toLowerCase().trim().replace(":", "h");
  if (clean.includes("h")) {
    const [hours, mins] = clean.split("h");
    const h = String(Number(hours)).padStart(2, "0");
    const m = mins ? String(Number(mins)).padStart(2, "0") : "00";
    return `${h}:${m}`;
  }
  const h = String(Number(clean)).padStart(2, "0");
  return `${h}:00`;
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Separa uma frase em atendimentos distintos.
 *
 * "Carla às 9:00, Julia às 15:00" e "atendo às 9:00 e às 14:00" descrevem dois
 * compromissos separados — não um bloco contínuo. Sem essa separação, o parser
 * lia os dois horários como as pontas de um intervalo e bloqueava a tarde inteira.
 *
 * A exceção é "entre X e Y", onde o "e" faz parte da construção do intervalo.
 */
function splitEnumeration(segment: string): string[] {
  if (/\bentre\b/i.test(segment)) return [segment];

  return segment
    .split(/\s*,\s*|\s+e\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function getNextDateForDayOfWeek(targetDay: number, referenceDate: Date = new Date()): Date {
  const currentDay = referenceDate.getDay();
  let diff = targetDay - currentDay;
  if (diff < 0) {
    diff += 7; // Próxima semana
  }
  const result = new Date(referenceDate);
  result.setDate(referenceDate.getDate() + diff);
  return result;
}

export function parseScheduleText(text: string, referenceDate: Date = new Date()): ParsedDayPlan[] {
  if (!text || !text.trim()) return [];

  const lower = text.toLowerCase();
  const results: ParsedDayPlan[] = [];

  // Quebrar por frases ou pontuações
  const segments = lower
    .split(/[\n;.]+|\be\s+(?=segunda|terça|terca|quarta|quinta|sexta|sábado|sabado|domingo|amanhã|amanha|hoje)/gi)
    .map((s) => s.trim())
    .filter(Boolean);

  let currentTargetDate: Date | null = null;
  let currentLabel = "";

  for (const segment of segments) {
    // 1. Detectar Dia
    let detectedDate: Date | null = null;
    let label = "";

    if (/\bhoje\b/.test(segment)) {
      detectedDate = new Date(referenceDate);
      label = "Hoje (" + detectedDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ")";
    } else if (/\bamanh[aã]\b/.test(segment)) {
      detectedDate = new Date(referenceDate);
      detectedDate.setDate(referenceDate.getDate() + 1);
      label = "Amanhã (" + detectedDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ")";
    } else {
      for (const [name, dayIdx] of Object.entries(WEEKDAY_INDEX_MAP)) {
        const regex = new RegExp(`\\b${name}\\b`, "i");
        if (regex.test(segment)) {
          detectedDate = getNextDateForDayOfWeek(dayIdx, referenceDate);
          label =
            detectedDate.toLocaleDateString("pt-BR", { weekday: "long" }) +
            " (" +
            detectedDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) +
            ")";
          break;
        }
      }

      if (!detectedDate) {
        const matchDay = segment.match(/dia\s+(\d{1,2})/);
        if (matchDay) {
          const dayNum = Number(matchDay[1]);
          detectedDate = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), dayNum);
          if (detectedDate < referenceDate) {
            detectedDate.setMonth(detectedDate.getMonth() + 1);
          }
          label = "Dia " + dayNum + " (" + detectedDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ")";
        }
      }
    }

    if (detectedDate) {
      currentTargetDate = detectedDate;
      currentLabel = label;
    }

    // Se ainda não detectou data, assume hoje como padrão
    if (!currentTargetDate) {
      currentTargetDate = new Date(referenceDate);
      currentLabel = "Hoje (" + currentTargetDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ")";
    }

    const slotItems: ParsedSlotItem[] = [];

    // Cada trecho enumerado é um atendimento independente, analisado por conta própria.
    for (const chunk of splitEnumeration(segment)) {
      // 2. Detectar Contexto de Intenção: Ocupado/Atendendo vs Livre/Disponível
      // No estúdio, cadastrar horários significa que ela estará atendendo/ocupada,
      // a menos que ela diga explicitamente que estará livre/disponível/folga.
      const isExplicitlyFreeIntent = /\b(livre|livres|dispon[ií]vel|dispon[ií]veis|abert[ao]|abrir|folga)\b/i.test(chunk);
      const isBookedIntent = !isExplicitlyFreeIntent;

      // 3. Extrair Nome da Cliente (se houver)
      let clientName = "";
      const clientMatch = chunk.match(/(?:atender|cliente|com|para)\s+(?:a|o)?\s*([a-záàâãéèêíïóôõöúçñ]+(?:\s+[a-záàâãéèêíïóôõöúçñ]+)?)/i);
      if (clientMatch) {
        const words = clientMatch[1].trim().split(/\s+/);
        const validWords: string[] = [];
        for (const w of words) {
          const lower = w.toLowerCase();
          if (STOP_WORDS.has(lower)) break; // Para ao bater em preposição ou dia (ex: "na", "no", "em")
          validWords.push(w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
        }
        if (validWords.length > 0) {
          clientName = validWords.join(" ");
        }
      }
      if (!clientName && isBookedIntent) {
        clientName = "Cliente";
      }

      // 4. Extrair Serviço (se houver)
      let serviceName = "";
      for (const srv of KNOWN_SERVICES) {
        if (chunk.includes(srv)) {
          serviceName = srv
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          break;
        }
      }

      // 5. Detectar Intervalo (Ex: "18:00 as 19:30", "das 18:00 às 19:30", "18h-19h30", "18:00 até 19:30")
      // Limpar aspas e acentos comuns que podem quebrar regex
      const cleanChunk = chunk
        .replace(/["'“”«»]/g, "")
        .replace(/\bás\b/gi, "às")
        .replace(/\bate\b/gi, "até");

      let detectedInterval: { startTime: string; endTime: string } | null = null;

      // Estratégia A: dois horários dentro de um mesmo trecho descrevem "de X até Y".
      // Como as enumerações já foram separadas antes, não é preciso adivinhar o conector:
      // se sobraram dois horários juntos, eles são as pontas de um bloco contínuo.
      const timeMatchRegex = /\b([01]?\d|2[0-3])(?::([0-5]\d)|h([0-5]\d)?)?\b/gi;
      const timeMatches = Array.from(cleanChunk.matchAll(timeMatchRegex)).filter((m) => {
        const raw = m[0];
        // Aceita horários com ':' ou 'h', ou números precedidos por conectores de horário
        return raw.includes(":") || raw.includes("h") || (m.index !== undefined && cleanChunk.slice(Math.max(0, m.index - 6), m.index).match(/(?:das?|às?|as?|de|até|ate|entre)\s*$/i));
      });

      if (timeMatches.length >= 2) {
        const sTime = normalizeTime(timeMatches[0][0]);
        const eTime = normalizeTime(timeMatches[1][0]);

        if (timeToMinutes(eTime) > timeToMinutes(sTime)) {
          detectedInterval = { startTime: sTime, endTime: eTime };
        }
      }

      // Estratégia B: Regex abrangente de intervalo (caso algum horário tenha formato resumido ex: "18 as 19:30")
      if (!detectedInterval) {
        const fallbackRegex = /(?:(?:das?|de|a\s+partir\s+das?|às?|as?|entre)\s+)?([01]?\d|2[0-3])(?::([0-5]\d)|h([0-5]\d)?)?\s*(?:da\s+manhã|da\s+tarde|da\s+noite)?\s*(?:até\s+as?|até\s+às?|até|ate|as|às|a|-|e|ao)\s*([01]?\d|2[0-3])(?::([0-5]\d)|h([0-5]\d)?)?/i;
        const match = cleanChunk.match(fallbackRegex);
        if (match) {
          const rawStartH = match[1];
          const rawStartM = match[2] || match[3] || "00";
          const rawEndH = match[4];
          const rawEndM = match[5] || match[6] || "00";
          const sTime = `${String(Number(rawStartH)).padStart(2, "0")}:${rawStartM.padStart(2, "0")}`;
          const eTime = `${String(Number(rawEndH)).padStart(2, "0")}:${rawEndM.padStart(2, "0")}`;
          if (timeToMinutes(eTime) > timeToMinutes(sTime)) {
            detectedInterval = { startTime: sTime, endTime: eTime };
          }
        }
      }

      if (detectedInterval) {
        const { startTime, endTime } = detectedInterval;
        const durationMins = timeToMinutes(endTime) - timeToMinutes(startTime);
        const durationHours = Math.floor(durationMins / 60);
        const remainingMins = durationMins % 60;
        const durationText =
          durationHours > 0
            ? `${durationHours}h${remainingMins > 0 ? remainingMins + "min" : ""}`
            : `${remainingMins} min`;

        if (isBookedIntent) {
          // Bloqueia todos os blocos de 30 em 30 minutos dentro do intervalo de atendimento
          // Ex: das 18:00 até as 19:30 -> bloqueia 18:00, 18:30, 19:00 e 19:30
          for (let m = timeToMinutes(startTime); m <= timeToMinutes(endTime); m += 30) {
            const h = String(Math.floor(m / 60)).padStart(2, "0");
            const min = String(m % 60).padStart(2, "0");
            const slotTime = `${h}:${min}`;
            slotItems.push({
              time: slotTime,
              status: "booked",
              clientName: clientName || "Cliente",
              serviceName: serviceName || "Atendimento",
              notes: `Atendimento das ${startTime} até as ${endTime} (${durationText})`,
              durationLabel: `até as ${endTime} (${durationText})`,
            });
          }
        } else {
          // Se for intenção explícita de estar livre, abre blocos de 30 min dentro do intervalo
          for (let m = timeToMinutes(startTime); m < timeToMinutes(endTime); m += 30) {
            const h = String(Math.floor(m / 60)).padStart(2, "0");
            const min = String(m % 60).padStart(2, "0");
            slotItems.push({
              time: `${h}:${min}`,
              status: "available",
              notes: `Janela livre até as ${endTime}`,
              durationLabel: `Janela até ${endTime}`,
            });
          }
        }
      } else {
        // 6. Horários pontuais únicos: "às 7h", "14:00", etc.
        const timeRegex = /\b([01]?\d|2[0-3])(?::([0-5]\d)|h([0-5]\d)?)\b/gi;
        const singleMatches = Array.from(cleanChunk.matchAll(timeRegex));

        for (const tm of singleMatches) {
          const t = normalizeTime(tm[0]);
          slotItems.push({
            time: t,
            status: isBookedIntent ? "booked" : "available",
            clientName: isBookedIntent ? clientName || "Cliente" : undefined,
            serviceName: serviceName || undefined,
            notes: isBookedIntent ? `Agendado às ${t}` : "Horário livre",
          });
        }
      }
    }

    if (slotItems.length > 0) {
      const dateStr = formatIso(currentTargetDate);
      const existing = results.find((r) => r.date === dateStr);
      if (existing) {
        for (const item of slotItems) {
          const foundIdx = existing.items.findIndex((i) => i.time === item.time);
          if (foundIdx >= 0) {
            existing.items[foundIdx] = item;
          } else {
            existing.items.push(item);
          }
        }
        existing.items.sort((a, b) => a.time.localeCompare(b.time));
      } else {
        results.push({
          date: dateStr,
          dayLabel: currentLabel,
          items: slotItems.sort((a, b) => a.time.localeCompare(b.time)),
        });
      }
    }
  }

  return results;
}

/**
 * Converte planos legados baseados em slots individuais de 30 minutos em
 * atendimentos contínuos com início e término para exibição unificada.
 */
export function convertPlansToAppointments(plans: ParsedDayPlan[]): ProposedAppointment[] {
  const result: ProposedAppointment[] = [];

  for (const plan of plans) {
    if (!plan.items || plan.items.length === 0) continue;

    const sorted = [...plan.items].sort((a, b) => a.time.localeCompare(b.time));

    let currentGroup: {
      startTime: string;
      lastTime: string;
      clientName: string;
      serviceName: string;
      status: "booked" | "blocked";
      notes?: string;
    } | null = null;

    for (const item of sorted) {
      const client = item.clientName || "Cliente";
      const service = item.serviceName || "Atendimento";
      const status: "booked" | "blocked" = item.status === "booked" ? "booked" : "blocked";

      if (!currentGroup) {
        currentGroup = {
          startTime: item.time,
          lastTime: item.time,
          clientName: client,
          serviceName: service,
          status,
          notes: item.notes,
        };
        continue;
      }

      const lastMins = timeToMinutes(currentGroup.lastTime);
      const curMins = timeToMinutes(item.time);
      const isConsecutive = curMins === lastMins + 30;
      const sameMetadata =
        currentGroup.clientName === client &&
        currentGroup.serviceName === service &&
        currentGroup.status === status;

      if (isConsecutive && sameMetadata) {
        currentGroup.lastTime = item.time;
      } else {
        const endMins =
          currentGroup.startTime === currentGroup.lastTime
            ? timeToMinutes(currentGroup.lastTime) + 30
            : timeToMinutes(currentGroup.lastTime);

        result.push({
          date: plan.date,
          dayLabel: plan.dayLabel,
          startTime: currentGroup.startTime,
          endTime: minutesToTime(endMins),
          clientName: currentGroup.clientName,
          serviceName: currentGroup.serviceName,
          status: currentGroup.status,
          notes: currentGroup.notes,
        });

        currentGroup = {
          startTime: item.time,
          lastTime: item.time,
          clientName: client,
          serviceName: service,
          status,
          notes: item.notes,
        };
      }
    }

    if (currentGroup) {
      const endMins =
        currentGroup.startTime === currentGroup.lastTime
          ? timeToMinutes(currentGroup.lastTime) + 30
          : timeToMinutes(currentGroup.lastTime);

      result.push({
        date: plan.date,
        dayLabel: plan.dayLabel,
        startTime: currentGroup.startTime,
        endTime: minutesToTime(endMins),
        clientName: currentGroup.clientName,
        serviceName: currentGroup.serviceName,
        status: currentGroup.status,
        notes: currentGroup.notes,
      });
    }
  }

  return result;
}

