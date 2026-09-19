import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createScheduleAdminSchema } from "./validations";

describe("createScheduleAdminSchema", () => {
  it("valida um atendimento correto com sucesso", () => {
    const input = {
      date: "2026-09-20",
      startTime: "09:00",
      endTime: "10:30",
      status: "booked" as const,
      clientName: "Mariana Silva",
      serviceName: "Extensão Fox",
      clientPhone: "(11) 98765-4321",
    };

    const result = createScheduleAdminSchema.safeParse(input);
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.clientName, "Mariana Silva");
      assert.equal(result.data.serviceName, "Extensão Fox");
    }
  });

  it("permite clientPhone vazio ou omitido", () => {
    const input = {
      date: "2026-09-20",
      startTime: "14:00",
      endTime: "15:00",
      status: "blocked" as const,
      clientName: "Flávia Viana",
      serviceName: "Manutenção",
    };

    const result = createScheduleAdminSchema.safeParse(input);
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.clientPhone, undefined);
    }
  });

  it("rejeita quando endTime <= startTime", () => {
    const input = {
      date: "2026-09-20",
      startTime: "10:30",
      endTime: "10:00",
      status: "booked" as const,
      clientName: "Mariana",
      serviceName: "Design com Henna",
    };

    const result = createScheduleAdminSchema.safeParse(input);
    assert.equal(result.success, false);
  });

  it("rejeita horários fora da grade de 30 min", () => {
    const input = {
      date: "2026-09-20",
      startTime: "10:15",
      endTime: "11:00",
      status: "booked" as const,
      clientName: "Mariana",
      serviceName: "Design com Henna",
    };

    const result = createScheduleAdminSchema.safeParse(input);
    assert.equal(result.success, false);
  });

  it("rejeita quando clientName ou serviceName são vazios", () => {
    const input = {
      date: "2026-09-20",
      startTime: "10:00",
      endTime: "11:00",
      status: "booked" as const,
      clientName: "",
      serviceName: "",
    };

    const result = createScheduleAdminSchema.safeParse(input);
    assert.equal(result.success, false);
  });
});
