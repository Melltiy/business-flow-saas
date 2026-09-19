import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTimeStr,
  timeToMinutes,
  minutesToTime,
  isTimeInInterval,
  getSlotsInInterval,
  computePublicSlots,
  getBuildingSlotsForDate,
} from "./schedule-intervals";

describe("schedule-intervals: funções puras", () => {
  it("normaliza strings de horário com precisão", () => {
    assert.equal(normalizeTimeStr("18:00:00"), "18:00");
    assert.equal(normalizeTimeStr("19:30"), "19:30");
    assert.equal(normalizeTimeStr("7:0"), "07:00");
    assert.equal(normalizeTimeStr(""), "");
  });

  it("converte entre minutos e horário HH:mm", () => {
    assert.equal(timeToMinutes("18:00"), 1080);
    assert.equal(timeToMinutes("19:30"), 1170);
    assert.equal(minutesToTime(1080), "18:00");
    assert.equal(minutesToTime(1170), "19:30");
  });

  it("respeita a regra estrita do intervalo: S <= T <= E", () => {
    const start = "18:00";
    const end = "19:30";

    // Antes do início: livre
    assert.equal(isTimeInInterval("17:30", start, end), false);

    // No início: ocupado
    assert.equal(isTimeInInterval("18:00", start, end), true);

    // Meio: ocupado
    assert.equal(isTimeInInterval("18:30", start, end), true);
    assert.equal(isTimeInInterval("19:00", start, end), true);

    // No término: OCUPADO (o slot do horário final TAMBÉM é bloqueado pela regra S <= T <= E)
    assert.equal(isTimeInInterval("19:30", start, end), true);

    // Depois do término: livre
    assert.equal(isTimeInInterval("20:00", start, end), false);
  });

  it("gera a lista correta de slots ocupados em um intervalo (incluindo o slot final)", () => {
    const slots = getSlotsInInterval("18:00", "19:30");
    assert.deepEqual(slots, ["18:00", "18:30", "19:00", "19:30"]);
  });

  it("calcula disponibilidade pública bloqueando o slot final (S <= T <= E)", () => {
    const buildingSlots = [
      "14:30", "15:00", "15:30", "16:00", "16:30",
      "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00"
    ];

    // Dois atendimentos ocupados
    const busyIntervals = [
      { startTime: "15:00", endTime: "16:30" }, // Mariana
      { startTime: "18:00:00", endTime: "19:30:00" }, // Vitória (com segundos do postgres)
    ];

    const computed = computePublicSlots(buildingSlots, busyIntervals);
    const availableMap = new Map(computed.map((s) => [s.time, s.available]));

    // 14:30 livre
    assert.equal(availableMap.get("14:30"), true);

    // Mariana (15:00 às 16:30): 15:00, 15:30, 16:00 E 16:30 bloqueados
    assert.equal(availableMap.get("15:00"), false);
    assert.equal(availableMap.get("15:30"), false);
    assert.equal(availableMap.get("16:00"), false);
    assert.equal(availableMap.get("16:30"), false); // 16:30 fica BLOQUEADO!

    // Entre atendimentos: 17:00 e 17:30 livres
    assert.equal(availableMap.get("17:00"), true);
    assert.equal(availableMap.get("17:30"), true);

    // Vitória (18:00 às 19:30): 18:00, 18:30, 19:00 E 19:30 bloqueados
    assert.equal(availableMap.get("18:00"), false);
    assert.equal(availableMap.get("18:30"), false);
    assert.equal(availableMap.get("19:00"), false);
    assert.equal(availableMap.get("19:30"), false); // 19:30 fica BLOQUEADO!

    // Após atendimento: 20:00 livre
    assert.equal(availableMap.get("20:00"), true);
  });
});

describe("Casos obrigatórios da regra S <= T <= E na plataforma pública", () => {
  it("caso real: atendimento de 10:00 até 17:30 deixa 17:30 INDISPONÍVEL na lista pública", () => {
    // Mesma função que monta os slots da grade pública na semana (ex: terça 22/09/2026)
    const { slots: buildingSlots } = getBuildingSlotsForDate("2026-09-22");
    const busyIntervals = [{ startTime: "10:00", endTime: "17:30" }];

    // Caminho idêntico ao executado por getPublicScheduleForDate
    const publicSlots = computePublicSlots(buildingSlots, busyIntervals);
    const map = new Map(publicSlots.map((s) => [s.time, s.available]));

    // Antes do início: 09:30 livre
    assert.equal(map.get("09:30"), true, "09:30 deve estar disponível");

    // Todo o miolo do atendimento: 10:00 até 17:00 bloqueados
    const blockedSlots = [
      "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
      "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
      "16:00", "16:30", "17:00"
    ];
    for (const t of blockedSlots) {
      assert.equal(map.get(t), false, `${t} deve estar indisponível`);
    }

    // Horário de término 17:30 TEM QUE ESTAR INDISPONÍVEL
    assert.equal(map.get("17:30"), false, "17:30 (slot de término) deve estar INDISPONÍVEL");

    // Após o atendimento: 18:00 livre
    assert.equal(map.get("18:00"), true, "18:00 deve estar disponível");
  });

  it("caso de hora cheia: atendimento de 16:00 até 17:00 deixa 16:00, 16:30 e 17:00 todos INDISPONÍVEIS", () => {
    const { slots: buildingSlots } = getBuildingSlotsForDate("2026-09-22");
    const busyIntervals = [{ startTime: "16:00", endTime: "17:00" }];

    const publicSlots = computePublicSlots(buildingSlots, busyIntervals);
    const map = new Map(publicSlots.map((s) => [s.time, s.available]));

    assert.equal(map.get("15:30"), true, "15:30 deve estar disponível");
    assert.equal(map.get("16:00"), false, "16:00 deve estar indisponível");
    assert.equal(map.get("16:30"), false, "16:30 deve estar indisponível");
    assert.equal(map.get("17:00"), false, "17:00 deve estar INDISPONÍVEL");
    assert.equal(map.get("17:30"), true, "17:30 deve estar disponível");
  });

  it("grade do edifício chega até 22:00 de segunda a sexta e até 13:00 no sábado", () => {
    // Terça-feira (semana)
    const { slots: weekSlots } = getBuildingSlotsForDate("2026-09-22");
    assert.ok(weekSlots.includes("22:00"), "Grade da semana deve incluir o slot 22:00");
    assert.equal(weekSlots[weekSlots.length - 1], "22:00", "O último slot da semana deve ser 22:00");

    // Sábado
    const { slots: satSlots } = getBuildingSlotsForDate("2026-09-26");
    assert.ok(satSlots.includes("13:00"), "Grade de sábado deve incluir o slot 13:00");
    assert.equal(satSlots[satSlots.length - 1], "13:00", "O último slot de sábado deve ser 13:00");
  });
});
