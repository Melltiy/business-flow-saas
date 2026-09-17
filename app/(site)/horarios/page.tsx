import { Metadata } from "next";
import { getPublicScheduleForDate } from "@/lib/db-schedule";
import HorariosClient from "./HorariosClient";

export const metadata: Metadata = {
  title: "Horários Disponíveis | Studio Flávia Viana",
  description:
    "Confira os horários de atendimento disponíveis para extensão de cílios, sobrancelhas e tratamentos faciais no Studio Flávia Viana em São Paulo.",
};

function getInitialDateString(): string {
  const d = new Date();
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default async function HorariosPage() {
  const initialDate = getInitialDateString();
  const scheduleData = await getPublicScheduleForDate(initialDate);

  return (
    <main className="min-h-screen bg-[#FBF7F4]">
      <HorariosClient
        initialDate={initialDate}
        initialSlots={scheduleData.slots}
        initialIsOpen={scheduleData.isOpen}
        initialOperatingHours={scheduleData.operatingHours}
      />
    </main>
  );
}
