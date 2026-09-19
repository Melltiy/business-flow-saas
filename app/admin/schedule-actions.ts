"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, requireLogin } from "@/lib/auth";
import { processChatWithGemini, ChatAiResult } from "@/lib/gemini";
import {
  getAdminScheduleForDate,
  saveSlotStatusAdmin,
  createScheduleAdmin,
  deleteSlotAdmin,
  deleteMultipleSlotsAdmin,
  deleteAllSlotsForDateAdmin,
  deleteAppointmentAdmin,
  deleteMultipleAppointmentsAdmin,
  updateAppointmentAdmin,
} from "@/lib/db-schedule";
import type { ProposedAppointment } from "@/lib/schedule-parser";
import {
  ScheduleUpdateInput,
  CreateScheduleAdminInput,
  UpdateScheduleAdminInput,
} from "@/lib/validations";

export async function fetchAdminDay(dateStr: string) {
  return await getAdminScheduleForDate(dateStr);
}

export async function createScheduleAction(input: CreateScheduleAdminInput) {
  const result = await createScheduleAdmin(input);
  if (result.success) {
    revalidatePath("/horarios");
    revalidatePath("/admin");
  }
  return result;
}

export async function deleteAppointmentAction(id: string) {
  const result = await deleteAppointmentAdmin(id);
  if (result.success) {
    revalidatePath("/horarios");
    revalidatePath("/admin");
  }
  return result;
}

export async function deleteMultipleAppointmentsAction(ids: string[]) {
  const result = await deleteMultipleAppointmentsAdmin(ids);
  if (result.success) {
    revalidatePath("/horarios");
    revalidatePath("/admin");
  }
  return result;
}

export async function updateAppointmentAction(input: UpdateScheduleAdminInput) {
  const result = await updateAppointmentAdmin(input);
  if (result.success) {
    revalidatePath("/horarios");
    revalidatePath("/admin");
  }
  return result;
}

export async function updateSlotStatusAction(input: ScheduleUpdateInput) {
  const result = await saveSlotStatusAdmin(input);
  revalidatePath("/horarios");
  revalidatePath("/admin");
  return result;
}

export async function deleteSlotAction(dateStr: string, timeSlot: string) {
  const result = await deleteSlotAdmin(dateStr, timeSlot);
  revalidatePath("/horarios");
  revalidatePath("/admin");
  return result;
}

export async function deleteMultipleSlotsAction(dateStr: string, timeSlots: string[]) {
  const result = await deleteMultipleSlotsAdmin(dateStr, timeSlots);
  revalidatePath("/horarios");
  revalidatePath("/admin");
  return result;
}

export async function deleteAllSlotsForDateAction(dateStr: string) {
  const result = await deleteAllSlotsForDateAdmin(dateStr);
  revalidatePath("/horarios");
  revalidatePath("/admin");
  return result;
}

export async function batchApplyScheduleAction(
  plans: Array<{
    date: string;
    items: Array<{
      time: string;
      status: "available" | "booked";
      clientName?: string;
      serviceName?: string;
      notes?: string;
    }>;
  }>
) {
  let count = 0;
  for (const plan of plans) {
    for (const item of plan.items) {
      await saveSlotStatusAdmin({
        date: plan.date,
        timeSlot: item.time,
        status: item.status,
        clientName: item.clientName,
        serviceName: item.serviceName,
        notes: item.notes,
      });
      count++;
    }
  }
  revalidatePath("/horarios");
  revalidatePath("/admin");
  return { success: true, count };
}

export async function batchApplyAppointmentsAction(
  appointments: ProposedAppointment[]
): Promise<{ success: boolean; count?: number; error?: string }> {
  await requireLogin();
  let count = 0;

  for (const app of appointments) {
    const res = await createScheduleAdmin({
      date: app.date,
      startTime: app.startTime,
      endTime: app.endTime,
      clientName: app.clientName,
      serviceName: app.serviceName,
      status: app.status,
      clientPhone: undefined,
    });

    if (!res.success) {
      const isConflict =
        res.error?.toLowerCase().includes("já existe") ||
        res.error?.toLowerCase().includes("sobreposicao") ||
        res.error?.toLowerCase().includes("conflit");

      const motivo = isConflict
        ? "já existe outro agendamento nesse horário."
        : (res.error || "dados inválidos.");

      return {
        success: false,
        error: `Não foi possível salvar o atendimento de ${app.clientName} (${app.startTime} às ${app.endTime} no dia ${app.date}): ${motivo}`,
      };
    }

    count++;
  }

  revalidatePath("/horarios");
  revalidatePath("/admin");
  return { success: true, count };
}

export async function logoutAction() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}

export async function askAdminChatAction(message: string): Promise<ChatAiResult> {
  await requireLogin();
  return await processChatWithGemini(message);
}

