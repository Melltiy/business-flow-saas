import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  isSlotInPast,
  getSaoPauloNow,
  getInitialDateStringSaoPaulo,
} from "./date-utils";

describe("lib/date-utils — Regra estrita de horário passado (fuso São Paulo)", () => {
  const TODAY = "2026-09-18";

  test("no minuto exato do horário, o slot AINDA DEVE ESTAR DISPONÍVEL (isPast: false)", () => {
    // Às 14:30 em ponto, o slot das 14:30 ainda NÃO passou
    const nowExato = { dateStr: TODAY, timeStr: "14:30" };
    assert.equal(
      isSlotInPast("14:30", TODAY, nowExato),
      false,
      "Às 14:30 em ponto, o slot de 14:30 deve continuar disponível"
    );
  });

  test("um minuto depois do horário, o slot FICA EXPIRADO (isPast: true)", () => {
    // Às 14:31, o slot das 14:30 já passou
    const nowUmMinutoDepois = { dateStr: TODAY, timeStr: "14:31" };
    assert.equal(
      isSlotInPast("14:30", TODAY, nowUmMinutoDepois),
      true,
      "Às 14:31, o slot de 14:30 deve ser considerado passado"
    );
  });

  test("um minuto antes do horário, o slot CONTINUA DISPONÍVEL (isPast: false)", () => {
    // Às 14:29, o slot das 14:30 ainda não passou
    const nowUmMinutoAntes = { dateStr: TODAY, timeStr: "14:29" };
    assert.equal(
      isSlotInPast("14:30", TODAY, nowUmMinutoAntes),
      false,
      "Às 14:29, o slot de 14:30 deve continuar disponível"
    );
  });

  test("exemplo real informado pela cliente: às 18:00 o slot de 13:00 já passou e 19:00 é futuro", () => {
    const now18h = { dateStr: TODAY, timeStr: "18:00" };
    // 13:00 já passou
    assert.equal(isSlotInPast("13:00", TODAY, now18h), true);
    // 17:30 já passou
    assert.equal(isSlotInPast("17:30", TODAY, now18h), true);
    // 18:00 em ponto ainda é o minuto corrente do slot
    assert.equal(isSlotInPast("18:00", TODAY, now18h), false);
    // 18:30 é futuro
    assert.equal(isSlotInPast("18:30", TODAY, now18h), false);
    // 19:00 é futuro
    assert.equal(isSlotInPast("19:00", TODAY, now18h), false);
  });

  test("em datas futuras, NENHUM horário do dia é considerado passado", () => {
    const nowHoje = { dateStr: TODAY, timeStr: "21:30" };
    const amanhã = "2026-09-19";

    // Mesmo que o relógio hoje seja 21:30, amanhã de manhã às 07:00 é futuro
    assert.equal(isSlotInPast("07:00", amanhã, nowHoje), false);
    assert.equal(isSlotInPast("10:00", amanhã, nowHoje), false);
    assert.equal(isSlotInPast("14:30", amanhã, nowHoje), false);
    assert.equal(isSlotInPast("21:30", amanhã, nowHoje), false);
  });

  test("em datas passadas, TODOS os horários são considerados passados", () => {
    const nowHoje = { dateStr: TODAY, timeStr: "08:00" };
    const ontem = "2026-09-17";

    assert.equal(isSlotInPast("07:00", ontem, nowHoje), true);
    assert.equal(isSlotInPast("14:30", ontem, nowHoje), true);
    assert.equal(isSlotInPast("22:00", ontem, nowHoje), true);
  });

  test("getSaoPauloNow retorna formato válido de data e hora", () => {
    const now = getSaoPauloNow();
    assert.match(now.dateStr, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(now.timeStr, /^\d{2}:\d{2}$/);
  });

  test("getInitialDateStringSaoPaulo pula domingos e avança para segunda-feira", () => {
    // 2026-09-20 é domingo
    const domingo = new Date("2026-09-20T15:00:00Z");
    const proxDia = getInitialDateStringSaoPaulo(domingo);
    // Deve avançar para segunda-feira 2026-09-21
    assert.equal(proxDia, "2026-09-21");

    // 2026-09-18 é sexta-feira
    const sexta = new Date("2026-09-18T15:00:00Z");
    const sextaDia = getInitialDateStringSaoPaulo(sexta);
    assert.equal(sextaDia, "2026-09-18");
  });
});
