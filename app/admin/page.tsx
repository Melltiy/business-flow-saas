import { Metadata } from "next";
import { requireLogin } from "@/lib/auth";
import { getAdminScheduleForDate } from "@/lib/db-schedule";
import { getSuggestions } from "@/lib/db-suggestions";
import { getSaoPauloNow } from "@/lib/date-utils";
import AdminDashboardClient from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Painel Administrativo | Aura Studio",
};

export default async function AdminHome() {
  await requireLogin();

  const today = getSaoPauloNow().dateStr;
  const [scheduleData, suggestions] = await Promise.all([
    getAdminScheduleForDate(today),
    getSuggestions(),
  ]);

  return (
    <AdminDashboardClient
      initialDate={today}
      initialSlots={scheduleData.slots}
      initialIsOpen={scheduleData.isOpen}
      initialSuggestions={suggestions}
    />
  );
}