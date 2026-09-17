import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin } from "./supabaseAdmin";
import { getSupabaseClient } from "./supabaseClient";
import { requireLogin } from "./auth";
import { scheduleUpdateSchema, ScheduleUpdateInput, dateStringSchema, timeSlotSchema } from "./validations";

export interface PublicSlot {
  time: string;
  available: boolean;
  notes?: string;
}

export interface DayPublicSchedule {
  date: string;
  isOpen: boolean;
  operatingHours: string;
  slots: PublicSlot[];
}

export interface AdminSlotItem {
  id?: string;
  date: string;
  timeSlot: string;
  status: "available" | "booked" | "blocked";
  clientName?: string;
  clientPhone?: string;
  serviceName?: string;
  notes?: string;
  isCustom?: boolean;
}

// Grade de 30 em 30 minutos respeitando o horário de funcionamento do edifício:
// Segunda a Sexta: 07:00 às 22:00 (slots: 07:00 até 21:30)
// Sábado: 07:00 às 13:00 (slots: 07:00 até 12:30)
// Domingo: Fechado por padrão
export function getBuildingSlotsForDate(dateStr: string): { slots: string[]; operatingHours: string } {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const dayOfWeek = date.getDay(); // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado

  if (dayOfWeek === 0) {
    return { slots: [], operatingHours: "Fechado aos domingos" };
  }

  if (dayOfWeek === 6) {
    // Sábado: 7h às 13h (de 30 em 30 min)
    const satSlots = [
      "07:00", "07:30", "08:00", "08:30", "09:00", "09:30",
      "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"
    ];
    return { slots: satSlots, operatingHours: "Sábado: das 7h às 13h" };
  }

  // Segunda a Sexta: 7h às 22h (de 30 em 30 min, sem pular nenhum horário)
  const weekSlots: string[] = [];
  for (let h = 7; h < 22; h++) {
    const hh = String(h).padStart(2, "0");
    weekSlots.push(`${hh}:00`);
    weekSlots.push(`${hh}:30`);
  }
  return { slots: weekSlots, operatingHours: "Segunda a Sexta: das 7h às 22h" };
}

// --- PERSISTÊNCIA LOCAL DE FALLBACK ---
const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_PATH = path.join(DATA_DIR, "schedules.json");

function readLocalDb(): Record<string, AdminSlotItem> {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_DB_PATH)) {
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify({}), "utf-8");
      return {};
    }
    const content = fs.readFileSync(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(content || "{}");
  } catch {
    return {};
  }
}

function writeLocalDb(data: Record<string, AdminSlotItem>): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Erro ao gravar schedules locais:", err);
  }
}

// --- FUNÇÃO PÚBLICA E SEGURA ---
// Retorna a grade de 30 em 30 min do edifício.
// Horários marcados como ocupados pela Flávia vêm com available: false (ficam riscados na tela pública).
export async function getPublicScheduleForDate(dateStr: string): Promise<DayPublicSchedule> {
  dateStringSchema.parse(dateStr);

  const { slots: buildingSlots, operatingHours } = getBuildingSlotsForDate(dateStr);
  const supabase = getSupabaseAdmin() ?? getSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("schedules")
        .select("time_slot, status")
        .eq("date", dateStr);

      if (!error && data) {
        const dbStatusMap = new Map<string, string>();
        for (const item of data) {
          dbStatusMap.set(item.time_slot, item.status);
        }

        // Unir slots da grade com qualquer horário extra fora do padrão cadastrado pela Flávia
        const allTimesSet = new Set<string>([...buildingSlots, ...dbStatusMap.keys()]);
        const sortedTimes = Array.from(allTimesSet).sort();

        const slots: PublicSlot[] = sortedTimes.map((time) => {
          const status = dbStatusMap.get(time) ?? "available";
          return {
            time,
            available: status === "available",
          };
        });

        return {
          date: dateStr,
          isOpen: sortedTimes.length > 0,
          operatingHours,
          slots,
        };
      }
    } catch (err) {
      console.warn("Supabase query falhou, usando fallback:", err);
    }
  }

  // Fallback Local
  const localDb = readLocalDb();
  const prefix = `${dateStr}_`;
  const dbStatusMap = new Map<string, string>();

  for (const [key, item] of Object.entries(localDb)) {
    if (key.startsWith(prefix)) {
      dbStatusMap.set(item.timeSlot, item.status);
    }
  }

  const allTimesSet = new Set<string>([...buildingSlots, ...dbStatusMap.keys()]);
  const sortedTimes = Array.from(allTimesSet).sort();

  const slots: PublicSlot[] = sortedTimes.map((time) => {
    const status = dbStatusMap.get(time) ?? "available";
    return {
      time,
      available: status === "available",
    };
  });

  return {
    date: dateStr,
    isOpen: sortedTimes.length > 0,
    operatingHours,
    slots,
  };
}

// --- FUNÇÕES DO ADMINISTRADOR ---

export async function getAdminScheduleForDate(dateStr: string): Promise<{
  date: string;
  isOpen: boolean;
  operatingHours: string;
  slots: AdminSlotItem[];
}> {
  await requireLogin();
  dateStringSchema.parse(dateStr);

  const { slots: buildingSlots, operatingHours } = getBuildingSlotsForDate(dateStr);
  const buildingSet = new Set(buildingSlots);
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("schedules")
        .select("*")
        .eq("date", dateStr)
        .order("time_slot", { ascending: true });

      if (!error && data) {
        const slots: AdminSlotItem[] = data.map((row) => ({
          id: row.id,
          date: dateStr,
          timeSlot: row.time_slot,
          status: row.status,
          clientName: row.client_name ?? "",
          clientPhone: row.client_phone ?? "",
          serviceName: row.service_name ?? "",
          notes: row.notes ?? "",
          isCustom: !buildingSet.has(row.time_slot),
        }));

        return { date: dateStr, isOpen: true, operatingHours, slots };
      }
    } catch (err) {
      console.warn("Supabase admin query falhou, usando fallback:", err);
    }
  }

  // Fallback Local
  const localDb = readLocalDb();
  const prefix = `${dateStr}_`;
  const slots: AdminSlotItem[] = [];

  for (const [key, item] of Object.entries(localDb)) {
    if (key.startsWith(prefix)) {
      slots.push({
        id: item.id,
        date: dateStr,
        timeSlot: item.timeSlot,
        status: item.status,
        clientName: item.clientName ?? "",
        clientPhone: item.clientPhone ?? "",
        serviceName: item.serviceName ?? "",
        notes: item.notes ?? "",
        isCustom: !buildingSet.has(item.timeSlot),
      });
    }
  }

  slots.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));

  return { date: dateStr, isOpen: true, operatingHours, slots };
}

export async function saveSlotStatusAdmin(input: ScheduleUpdateInput): Promise<{ success: boolean }> {
  await requireLogin();
  const valid = scheduleUpdateSchema.parse(input);

  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { error } = await supabase.from("schedules").upsert(
        {
          date: valid.date,
          time_slot: valid.timeSlot,
          status: valid.status,
          client_name: valid.clientName || null,
          client_phone: valid.clientPhone || null,
          service_name: valid.serviceName || null,
          notes: valid.notes || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "date,time_slot" }
      );

      if (!error) return { success: true };
      console.error("Erro ao salvar no Supabase:", error);
    } catch (err) {
      console.error("Exceção Supabase admin upsert:", err);
    }
  }

  // Fallback Local
  const localDb = readLocalDb();
  const key = `${valid.date}_${valid.timeSlot}`;
  localDb[key] = {
    date: valid.date,
    timeSlot: valid.timeSlot,
    status: valid.status,
    clientName: valid.clientName || "",
    clientPhone: valid.clientPhone || "",
    serviceName: valid.serviceName || "",
    notes: valid.notes || "",
  };
  writeLocalDb(localDb);

  return { success: true };
}

export async function deleteSlotAdmin(dateStr: string, timeSlot: string): Promise<{ success: boolean }> {
  await requireLogin();
  dateStringSchema.parse(dateStr);
  timeSlotSchema.parse(timeSlot);

  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      await supabase
        .from("schedules")
        .delete()
        .eq("date", dateStr)
        .eq("time_slot", timeSlot);

      return { success: true };
    } catch (err) {
      console.error("Erro ao excluir slot no Supabase:", err);
    }
  }

  // Fallback Local
  const localDb = readLocalDb();
  const key = `${dateStr}_${timeSlot}`;
  delete localDb[key];
  writeLocalDb(localDb);

  return { success: true };
}

export async function deleteMultipleSlotsAdmin(dateStr: string, timeSlots: string[]): Promise<{ success: boolean }> {
  await requireLogin();
  dateStringSchema.parse(dateStr);
  if (!timeSlots || timeSlots.length === 0) return { success: true };

  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      await supabase
        .from("schedules")
        .delete()
        .eq("date", dateStr)
        .in("time_slot", timeSlots);

      return { success: true };
    } catch (err) {
      console.error("Erro ao excluir múltiplos slots no Supabase:", err);
    }
  }

  // Fallback Local
  const localDb = readLocalDb();
  for (const time of timeSlots) {
    const key = `${dateStr}_${time}`;
    delete localDb[key];
  }
  writeLocalDb(localDb);

  return { success: true };
}

export async function deleteAllSlotsForDateAdmin(dateStr: string): Promise<{ success: boolean }> {
  await requireLogin();
  dateStringSchema.parse(dateStr);

  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      await supabase
        .from("schedules")
        .delete()
        .eq("date", dateStr);

      return { success: true };
    } catch (err) {
      console.error("Erro ao excluir todos os slots da data no Supabase:", err);
    }
  }

  // Fallback Local
  const localDb = readLocalDb();
  const prefix = `${dateStr}_`;
  for (const key of Object.keys(localDb)) {
    if (key.startsWith(prefix)) {
      delete localDb[key];
    }
  }
  writeLocalDb(localDb);

  return { success: true };
}
