import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computePublicSlots } from "./schedule-intervals";

describe("Segurança contra falhas silenciosas", () => {
  it("não inventa horários livres quando os intervalos ocupados são informados", () => {
    const slots = ["18:00", "18:30", "19:00", "19:30"];
    const busy = [{ startTime: "18:00", endTime: "19:30" }];

    const result = computePublicSlots(slots, busy);
    const map = new Map(result.map((r) => [r.time, r.available]));

    // 18:00 até 19:30 bloqueados (inclusive o slot final 19:30)
    assert.equal(map.get("18:00"), false);
    assert.equal(map.get("18:30"), false);
    assert.equal(map.get("19:00"), false);
    assert.equal(map.get("19:30"), false);
  });

  it("garante que nenhum dado sensível de cliente está presente nos objetos de slot público", () => {
    const slots = ["10:00"];
    const busy = [{ startTime: "10:00", endTime: "11:00" }];
    const result = computePublicSlots(slots, busy);

    for (const slot of result) {
      assert.equal(Object.keys(slot).sort().join(","), "available,time");
      // @ts-expect-error verificação defensiva de chaves não existentes
      assert.equal(slot.clientName, undefined);
      // @ts-expect-error verificação defensiva de chaves não existentes
      assert.equal(slot.clientPhone, undefined);
      // @ts-expect-error verificação defensiva de chaves não existentes
      assert.equal(slot.serviceName, undefined);
    }
  });
});

describe("updateScheduleAdminSchema", () => {
  it("valida dados corretos de atualização", async () => {
    const { updateScheduleAdminSchema } = await import("./validations");
    const parsed = updateScheduleAdminSchema.safeParse({
      id: "c723afbb-ddfc-4323-b53d-d6d28db6a7d6",
      clientName: "Mariana Silva",
      serviceName: "Volume Russo",
      status: "booked",
      clientPhone: "(11) 98765-4321",
    });
    assert.equal(parsed.success, true);
  });

  it("rejeita ID não UUID", async () => {
    const { updateScheduleAdminSchema } = await import("./validations");
    const parsed = updateScheduleAdminSchema.safeParse({
      id: "invalid-id",
      clientName: "Mariana Silva",
      serviceName: "Volume Russo",
      status: "booked",
    });
    assert.equal(parsed.success, false);
  });

  it("rejeita status fora de booked/blocked", async () => {
    const { updateScheduleAdminSchema } = await import("./validations");
    const parsed = updateScheduleAdminSchema.safeParse({
      id: "c723afbb-ddfc-4323-b53d-d6d28db6a7d6",
      clientName: "Mariana Silva",
      serviceName: "Volume Russo",
      status: "available",
    });
    assert.equal(parsed.success, false);
  });
});
