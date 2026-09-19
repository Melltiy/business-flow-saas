import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { proposedAppointmentSchema } from "./gemini";
import { validateSearchRange } from "./db-schedule";
import { convertPlansToAppointments, ParsedDayPlan } from "./schedule-parser";

describe("lib/gemini e validações de IA", () => {
  test("validateSearchRange aceita intervalo de até 90 dias", () => {
    assert.doesNotThrow(() => {
      validateSearchRange("2026-09-01", "2026-11-20"); // ~80 dias
    });
    assert.doesNotThrow(() => {
      validateSearchRange("2026-09-01", "2026-09-01"); // mesmo dia
    });
  });

  test("validateSearchRange recusa intervalo maior que 90 dias", () => {
    assert.throws(
      () => {
        validateSearchRange("2026-01-01", "2026-04-10"); // 99 dias
      },
      (err: Error) => {
        return err.message.includes("90 dias");
      }
    );
  });

  test("validateSearchRange recusa data inicial posterior à data final", () => {
    assert.throws(
      () => {
        validateSearchRange("2026-10-15", "2026-10-10");
      },
      (err: Error) => {
        return err.message.includes("data inicial não pode ser maior");
      }
    );
  });

  test("proposedAppointmentSchema valida com sucesso atendimento proposto pela IA", () => {
    const validAppointment = {
      date: "2026-09-30",
      dayLabel: "Quarta-feira (30/09)",
      startTime: "13:00",
      endTime: "15:30",
      clientName: "Laura",
      serviceName: "Volume Russo",
      status: "booked" as const,
      notes: "Agendamento via assistente inteligente",
    };

    const parsed = proposedAppointmentSchema.safeParse(validAppointment);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.clientName, "Laura");
      assert.equal(parsed.data.startTime, "13:00");
      assert.equal(parsed.data.endTime, "15:30");
    }
  });

  test("proposedAppointmentSchema rejeita formatos inválidos de data, hora ou status", () => {
    // Data errada
    assert.equal(
      proposedAppointmentSchema.safeParse({
        date: "30-09-2026",
        dayLabel: "Quarta",
        startTime: "13:00",
        endTime: "15:30",
        clientName: "Laura",
        serviceName: "Volume Russo",
      }).success,
      false
    );

    // Hora de término errada
    assert.equal(
      proposedAppointmentSchema.safeParse({
        date: "2026-09-30",
        dayLabel: "Quarta",
        startTime: "13:00",
        endTime: "25:00",
        clientName: "Laura",
        serviceName: "Volume Russo",
      }).success,
      false
    );

    // Status inválido
    assert.equal(
      proposedAppointmentSchema.safeParse({
        date: "2026-09-30",
        dayLabel: "Quarta",
        startTime: "13:00",
        endTime: "15:30",
        clientName: "Laura",
        serviceName: "Volume Russo",
        status: "cancelado",
      }).success,
      false
    );
  });

  test("convertPlansToAppointments converte e agrupa slots contínuos do regex em atendimento único", () => {
    const mockPlans: ParsedDayPlan[] = [
      {
        date: "2026-09-22",
        dayLabel: "Terça-feira (22/09)",
        items: [
          { time: "14:00", status: "booked", clientName: "Carla", serviceName: "Volume Russo" },
          { time: "14:30", status: "booked", clientName: "Carla", serviceName: "Volume Russo" },
          { time: "15:00", status: "booked", clientName: "Carla", serviceName: "Volume Russo" },
          { time: "15:30", status: "booked", clientName: "Carla", serviceName: "Volume Russo" },
        ],
      },
    ];

    const appointments = convertPlansToAppointments(mockPlans);
    assert.equal(appointments.length, 1);
    assert.equal(appointments[0].clientName, "Carla");
    assert.equal(appointments[0].startTime, "14:00");
    assert.equal(appointments[0].endTime, "15:30");
  });

  test("convertPlansToAppointments lida com slot único de 30 minutos", () => {
    const mockPlans: ParsedDayPlan[] = [
      {
        date: "2026-09-25",
        dayLabel: "Sexta-feira (25/09)",
        items: [
          { time: "10:00", status: "booked", clientName: "Vitória", serviceName: "Extensão Fox" },
        ],
      },
    ];

    const appointments = convertPlansToAppointments(mockPlans);
    assert.equal(appointments.length, 1);
    assert.equal(appointments[0].startTime, "10:00");
    assert.equal(appointments[0].endTime, "10:30");
  });
});
