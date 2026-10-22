import { Metadata } from "next";
import { getPublicScheduleForDate } from "@/lib/db-schedule";
import { getInitialDateStringSaoPaulo } from "@/lib/date-utils";
import HorariosClient from "./HorariosClient";

export const metadata: Metadata = {
  title: "Horários Disponíveis | Aura Studio",
  description:
    "Confira os horários de atendimento disponíveis para extensão de cílios, sobrancelhas e tratamentos faciais no Aura Studio em São Paulo.",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HorariosPage() {
  const initialDate = getInitialDateStringSaoPaulo();
  const scheduleData = await getPublicScheduleForDate(initialDate);

  return (
    <main className="min-h-screen bg-[#FDF9FA]">
      <HorariosClient
        initialDate={initialDate}
        initialSlots={scheduleData.slots}
        initialIsOpen={scheduleData.isOpen}
        initialOperatingHours={scheduleData.operatingHours}
      />
    </main>
  );
}
