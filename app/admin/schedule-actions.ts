"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE } from "@/lib/auth";
import {
  getAdminScheduleForDate,
  saveSlotStatusAdmin,
  deleteSlotAdmin,
  deleteMultipleSlotsAdmin,
  deleteAllSlotsForDateAdmin,
} from "@/lib/db-schedule";
import { ScheduleUpdateInput } from "@/lib/validations";

export async function fetchAdminDay(dateStr: string) {
  return await getAdminScheduleForDate(dateStr);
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

export async function logoutAction() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}
