import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin } from "./supabaseAdmin";
import { getSupabaseClient } from "./supabaseClient";
import { requireLogin } from "./auth";
import {
  scheduleUpdateSchema,
  ScheduleUpdateInput,
  dateStringSchema,
  timeSlotSchema,
  createScheduleAdminSchema,
  CreateScheduleAdminInput,
  updateScheduleAdminSchema,
  UpdateScheduleAdminInput,
} from "./validations";
import {
  computePublicSlots,
  getSlotsInInterval,
  normalizeTimeStr,
  isTimeInInterval,
  minutesToTime,
  timeToMinutes,
  getBuildingSlotsForDate,
} from "./schedule-intervals";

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
  startTime?: string;
  endTime?: string;
}

export { getBuildingSlotsForDate } from "./schedule-intervals";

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
// SEGURANÇA: Lê exclusivamente da view public_busy (date, start_time, end_time) usando chave anon.
// NENHUM dado de cliente (nome, telefone, serviço, anotações) é selecionado ou exposto.
export async function getPublicScheduleForDate(dateStr: string): Promise<DayPublicSchedule> {
  dateStringSchema.parse(dateStr);

  const { slots: buildingSlots, operatingHours } = getBuildingSlotsForDate(dateStr);
  const supabase = getSupabaseClient();

  if (!supabase) {
    throw new Error("Conexão com o banco de dados não configurada.");
  }

  const { data, error } = await supabase
    .from("public_busy")
    .select("start_time, end_time")
    .eq("date", dateStr);

  if (error) {
    console.error("Erro ao consultar view public_busy no Supabase:", error);
    throw new Error("Não foi possível carregar a disponibilidade no momento. Tente novamente mais tarde.");
  }

  const busyIntervals = (data || []).map((row) => ({
    startTime: row.start_time,
    endTime: row.end_time,
  }));

  const slots = computePublicSlots(buildingSlots, busyIntervals);

  return {
    date: dateStr,
    isOpen: buildingSlots.length > 0,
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

  if (!supabase) {
    throw new Error("Conexão com o Supabase Admin não configurada.");
  }

  const { data, error } = await supabase
    .from("schedules")
    .select("id, date, start_time, end_time, status, client_name, client_phone, service_name")
    .eq("date", dateStr)
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Erro ao consultar schedules no Supabase:", error);
    throw new Error("Erro ao carregar os atendimentos do dia.");
  }

  const slots: AdminSlotItem[] = (data || []).map((row) => {
    const startTime = normalizeTimeStr(row.start_time);
    const endTime = normalizeTimeStr(row.end_time);
    return {
      id: row.id,
      date: dateStr,
      timeSlot: startTime,
      startTime,
      endTime,
      status: row.status as "available" | "booked" | "blocked",
      clientName: row.client_name ?? "",
      clientPhone: row.client_phone ?? "",
      serviceName: row.service_name ?? "",
      isCustom: !buildingSet.has(startTime),
    };
  });

  return { date: dateStr, isOpen: true, operatingHours, slots };
}

/**
 * Validação de intervalo de datas para consulta (limite de 90 dias).
 */
export function validateSearchRange(startDate: string, endDate: string): void {
  dateStringSchema.parse(startDate);
  dateStringSchema.parse(endDate);

  const startMs = new Date(`${startDate}T12:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T12:00:00Z`).getTime();
  const diffDays = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    throw new Error("A data inicial não pode ser maior que a data final.");
  }
  if (diffDays > 90) {
    throw new Error("O período máximo de consulta é de 90 dias. Por favor, quebre em partes.");
  }
}

/**
 * Consulta atendimentos em um intervalo de datas (somente leitura para IA e painel admin).
 * Limite máximo: 90 dias por consulta.
 */
export async function searchAdminSchedules({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}): Promise<Array<{
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  clientName: string;
  serviceName: string;
  clientPhone?: string;
}>> {
  await requireLogin();
  validateSearchRange(startDate, endDate);

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("Conexão com o banco de dados não configurada.");
  }

  const { data, error } = await supabase
    .from("schedules")
    .select("id, date, start_time, end_time, status, client_name, client_phone, service_name")
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Erro ao consultar agendamentos:", error);
    throw new Error("Erro ao consultar a agenda.");
  }

  return (data || []).map((row) => ({
    id: row.id,
    date: row.date,
    startTime: normalizeTimeStr(row.start_time),
    endTime: normalizeTimeStr(row.end_time),
    status: row.status,
    clientName: row.client_name || "Cliente",
    serviceName: row.service_name || "Atendimento",
    clientPhone: row.client_phone || undefined,
  }));
}

export async function saveSlotStatusAdmin(input: ScheduleUpdateInput): Promise<{ success: boolean }> {
  await requireLogin();
  const valid = scheduleUpdateSchema.parse(input);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const startTime = normalizeTimeStr(valid.timeSlot);
    const startMins = timeToMinutes(startTime);
    const endTime = minutesToTime(startMins + 30);

    const { data: existing } = await supabase
      .from("schedules")
      .select("id, start_time, end_time")
      .eq("date", valid.date);

    const match = (existing || []).find((row) =>
      isTimeInInterval(startTime, normalizeTimeStr(row.start_time), normalizeTimeStr(row.end_time))
    );

    if (match) {
      const { error: updateError } = await supabase
        .from("schedules")
        .update({
          status: valid.status,
          client_name: valid.clientName || "Cliente",
          client_phone: valid.clientPhone || null,
          service_name: valid.serviceName || "Atendimento",
        })
        .eq("id", match.id);

      if (updateError) {
        console.error("Erro ao atualizar agendamento no Supabase:", updateError);
        throw new Error("Erro ao atualizar agendamento.");
      }
    } else {
      const { error: insertError } = await supabase.from("schedules").insert({
        date: valid.date,
        start_time: startTime,
        end_time: endTime,
        status: valid.status,
        client_name: valid.clientName || "Cliente",
        client_phone: valid.clientPhone || null,
        service_name: valid.serviceName || "Atendimento",
      });

      if (insertError) {
        console.error("Erro ao inserir agendamento de slot no Supabase:", insertError);
        throw new Error("Erro ao gravar agendamento.");
      }
    }

    return { success: true };
  }

  return { success: true };
}

export async function deleteMultipleSlotsAdmin(
  dateStr: string,
  timeSlots: string[]
): Promise<{ success: boolean }> {
  await requireLogin();
  dateStringSchema.parse(dateStr);
  if (!timeSlots || timeSlots.length === 0) return { success: true };

  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error: selectError } = await supabase
      .from("schedules")
      .select("id, start_time, end_time")
      .eq("date", dateStr);

    if (selectError) {
      console.error("Erro ao consultar atendimentos para exclusão no Supabase:", selectError);
      throw new Error("Erro ao consultar atendimentos para exclusão.");
    }

    const idsToDelete = (data || [])
      .filter((row) => {
        const s = normalizeTimeStr(row.start_time);
        const e = normalizeTimeStr(row.end_time);
        return timeSlots.some((t) => isTimeInInterval(t, s, e));
      })
      .map((row) => row.id);

    if (idsToDelete.length > 0) {
      const { error: deleteError } = await supabase
        .from("schedules")
        .delete()
        .in("id", idsToDelete);

      if (deleteError) {
        console.error("Erro ao excluir atendimentos por ID no Supabase:", deleteError);
        throw new Error("Erro ao excluir agendamento.");
      }
    }

    return { success: true };
  }

  return { success: true };
}

export async function deleteSlotAdmin(dateStr: string, timeSlot: string): Promise<{ success: boolean }> {
  return await deleteMultipleSlotsAdmin(dateStr, [timeSlot]);
}

export async function deleteAllSlotsForDateAdmin(dateStr: string): Promise<{ success: boolean }> {
  await requireLogin();
  dateStringSchema.parse(dateStr);

  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase
      .from("schedules")
      .delete()
      .eq("date", dateStr);

    if (error) {
      console.error("Erro ao excluir todos os atendimentos da data no Supabase:", error);
      throw new Error("Erro ao limpar atendimentos do dia.");
    }

    return { success: true };
  }

  return { success: true };
}

export async function createScheduleAdmin(
  input: CreateScheduleAdminInput
): Promise<{ success: boolean; error?: string; id?: string }> {
  await requireLogin();
  const parsed = createScheduleAdminSchema.safeParse(input);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || "Dados de agendamento inválidos.";
    return { success: false, error: msg };
  }
  const valid = parsed.data;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("schedules")
        .insert({
          date: valid.date,
          start_time: valid.startTime,
          end_time: valid.endTime,
          client_name: valid.clientName,
          service_name: valid.serviceName,
          status: valid.status,
          client_phone: valid.clientPhone || null,
        })
        .select("id")
        .single();

      if (error) {
        console.error("Erro ao inserir atendimento no Supabase:", error);
        // Tratamento da constraint sem_sobreposicao (EXCLUDE / 23P01)
        if (
          error.code === "23P01" ||
          error.message?.includes("sem_sobreposicao") ||
          error.message?.includes("conflicting key value violates exclusion constraint")
        ) {
          return { success: false, error: "Já existe um atendimento nesse horário" };
        }
        if (error.message?.includes("fim_depois_do_inicio")) {
          return { success: false, error: "O horário de término deve ser posterior ao início" };
        }
        if (error.message?.includes("grade_30_min")) {
          return { success: false, error: "Os horários devem ser múltiplos de 30 minutos (:00 ou :30)" };
        }
        return { success: false, error: "Erro ao salvar atendimento no banco de dados." };
      }

      return { success: true, id: data?.id };
    } catch (err: unknown) {
      console.error("Exceção Supabase insert:", err);
      const errObj = err as { message?: string; code?: string };
      if (errObj?.message?.includes("conflicting key value") || errObj?.code === "23P01") {
        return { success: false, error: "Já existe um atendimento nesse horário" };
      }
      return { success: false, error: "Erro inesperado ao salvar atendimento." };
    }
  }

  return { success: false, error: "Conexão com o banco de dados não disponível." };
}

export async function deleteAppointmentAdmin(id: string): Promise<{ success: boolean; error?: string }> {
  await requireLogin();
  if (!id) return { success: false, error: "ID de agendamento não fornecido." };

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { success: false, error: "Conexão com o banco não disponível." };
  }

  const { error } = await supabase.from("schedules").delete().eq("id", id);
  if (error) {
    console.error("Erro ao excluir atendimento por ID:", error);
    return { success: false, error: "Falha ao excluir o atendimento no banco de dados." };
  }

  return { success: true };
}

export async function deleteMultipleAppointmentsAdmin(
  ids: string[]
): Promise<{ success: boolean; error?: string }> {
  await requireLogin();
  if (!ids || ids.length === 0) return { success: true };

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { success: false, error: "Conexão com o banco não disponível." };
  }

  const { error } = await supabase.from("schedules").delete().in("id", ids);
  if (error) {
    console.error("Erro ao excluir múltiplos atendimentos por ID:", error);
    return { success: false, error: "Falha ao excluir os atendimentos selecionados no banco." };
  }

  return { success: true };
}

export async function updateAppointmentAdmin(
  input: UpdateScheduleAdminInput
): Promise<{ success: boolean; error?: string }> {
  await requireLogin();
  const parsed = updateScheduleAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Dados inválidos." };
  }
  const valid = parsed.data;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { success: false, error: "Conexão com o banco não disponível." };
  }

  const { error } = await supabase
    .from("schedules")
    .update({
      client_name: valid.clientName,
      service_name: valid.serviceName,
      status: valid.status,
      client_phone: valid.clientPhone || null,
    })
    .eq("id", valid.id);

  if (error) {
    console.error("Erro ao atualizar atendimento por ID:", error);
    return { success: false, error: "Falha ao atualizar o atendimento no banco de dados." };
  }

  return { success: true };
}


