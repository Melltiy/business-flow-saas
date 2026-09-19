import { Metadata } from "next";
import { requireLogin } from "@/lib/auth";
import { getAdminScheduleForDate } from "@/lib/db-schedule";
import { getSaoPauloNow } from "@/lib/date-utils";
import AdminDashboardClient from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Painel Administrativo | Studio Flávia Viana",
};

export default async function AdminHome() {
  await requireLogin();

  const today = getSaoPauloNow().dateStr;
  const scheduleData = await getAdminScheduleForDate(today);

  return (
    <AdminDashboardClient
      initialDate={today}
      initialSlots={scheduleData.slots}
      initialIsOpen={scheduleData.isOpen}
    />
  );
}