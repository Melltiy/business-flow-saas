import { Metadata } from "next";
import { requireLogin } from "@/lib/auth";
import { getAdminScheduleForDate } from "@/lib/db-schedule";
import AdminDashboardClient from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Painel Administrativo | Studio Flávia Viana",
};

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default async function AdminHome() {
  await requireLogin();

  const today = getTodayString();
  const scheduleData = await getAdminScheduleForDate(today);

  return (
    <AdminDashboardClient
      initialDate={today}
      initialSlots={scheduleData.slots}
      initialIsOpen={scheduleData.isOpen}
    />
  );
}