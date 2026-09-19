import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseScheduleText } from "./schedule-parser";

// Quinta-feira, 17/09/2026 — referência fixa para os testes não dependerem do dia em que rodam.
const REF = new Date(2026, 8, 17);

function horarios(texto: string): string[] {
  return parseScheduleText(texto, REF)
    .flatMap((plano) => plano.items.map((item) => item.time))
    .sort();
}

function itens(texto: string) {
  return parseScheduleText(texto, REF).flatMap((plano) => plano.items);
}

describe("regra do intervalo: bloqueia S <= T <= E", () => {
  const frases = [
    "vou atender a Vitória das 18:00 às 19:30",
    "vou atender a Vitória das 18:00 as 19:30",
    "vou atender a Vitória de 18:00 a 19:30",
    "vou atender a Vitória das 18h às 19h30",
    "vou atender a Vitória 18:00 às 19:30",
    "vou atender a Vitória 18:00 - 19:30",
    "vou atender a Vitória 18:00 até 19:30",
    "atendimento da Vitória entre 18:00 e 19:30",
    "amanhã vou atender a Vitória das 18:00 às 19:30",
    "segunda vou atender a Vitória das 18:00 às 19:30",
    "vou atender a Vitória das 18:00 às 19:30 com volume russo",
    "Vou atender a Vitória das 18:00 às 19:30.",
    "tenho cliente das 18:00 às 19:30",
    "ocupada das 18:00 às 19:30",
  ];

  for (const frase of frases) {
    it(`"${frase}"`, () => {
      assert.deepEqual(horarios(frase), ["18:00", "18:30", "19:00", "19:30"]);
    });
  }

  it("o slot do horário final também é bloqueado", () => {
    assert.deepEqual(horarios("vou atender das 16:00 às 17:30"), ["16:00", "16:30", "17:00", "17:30"]);
  });

  it("intervalo de uma hora ocupa três slots (início, meio e fim)", () => {
    assert.deepEqual(horarios("das 9:00 até as 10:00"), ["09:00", "09:30", "10:00"]);
  });

  it("não impõe limite de duração a um bloco longo", () => {
    assert.deepEqual(horarios("não vou atender das 12:00 às 18:00"), [
      "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
      "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00",
    ]);
  });
});

describe("dois horários sem conector formam um bloco contínuo", () => {
  it("'Vitória 18:00 19:30' preenche o miolo e o término do atendimento", () => {
    assert.deepEqual(horarios("Vitória 18:00 19:30"), ["18:00", "18:30", "19:00", "19:30"]);
  });
});

describe("enumerações são atendimentos separados, não um intervalo", () => {
  it("separadas por 'e'", () => {
    assert.deepEqual(horarios("atendo às 9:00 e às 14:00"), ["09:00", "14:00"]);
  });

  it("separadas por vírgula", () => {
    assert.deepEqual(horarios("Carla às 9:00, Julia às 15:00"), ["09:00", "15:00"]);
  });

  it("'e outra' não engole a manhã inteira", () => {
    assert.deepEqual(horarios("tenho cliente às 9:00 e outra às 14:00"), ["09:00", "14:00"]);
  });

  it("'entre X e Y' continua sendo intervalo", () => {
    assert.deepEqual(horarios("atendimento entre 18:00 e 19:30"), ["18:00", "18:30", "19:00", "19:30"]);
  });
});

describe("intenção", () => {
  it("cadastrar horário significa ocupada por padrão", () => {
    assert.equal(itens("vou atender das 18:00 às 19:00")[0].status, "booked");
  });

  it("dizer que está livre abre a janela", () => {
    const resultado = itens("vou estar livre das 14:00 às 16:00");
    assert.equal(resultado.length, 4);
    assert.ok(resultado.every((item) => item.status === "available"));
  });
});

describe("grade de 30 em 30 minutos", () => {
  it("todo slot gerado cai em :00 ou :30", () => {
    const frases = [
      "vou atender das 18:00 às 19:30",
      "atendo às 9:00 e às 14:00",
      "Vitória 18:00 19:30",
      "vou estar livre das 14:00 às 16:00",
    ];
    for (const frase of frases) {
      for (const horario of horarios(frase)) {
        assert.match(horario, /^([01]\d|2[0-3]):(00|30)$/, `"${frase}" gerou ${horario}`);
      }
    }
  });
});
