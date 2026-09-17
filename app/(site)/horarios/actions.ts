"use server";

import { getPublicScheduleForDate, DayPublicSchedule } from "@/lib/db-schedule";

export async function fetchPublicDaySchedule(dateStr: string): Promise<DayPublicSchedule> {
  return await getPublicScheduleForDate(dateStr);
}
