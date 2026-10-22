import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { suggestionSchema } from "./db-suggestions";

describe("suggestionSchema", () => {
  it("aceita uma sugestão válida e aplica trim", () => {
    const input = { content: "  Adoraria que vocês fizessem extensão mega volume!  " };
    const result = suggestionSchema.safeParse(input);

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.content, "Adoraria que vocês fizessem extensão mega volume!");
    }
  });

  it("rejeita sugestão vazia ou apenas com espaços", () => {
    const input = { content: "    " };
    const result = suggestionSchema.safeParse(input);

    assert.equal(result.success, false);
    if (!result.success) {
      assert.match(result.error.issues[0]?.message ?? "", /pelo menos 3 caracteres/);
    }
  });

  it("rejeita sugestão com menos de 3 caracteres", () => {
    const input = { content: "Oi" };
    const result = suggestionSchema.safeParse(input);

    assert.equal(result.success, false);
    if (!result.success) {
      assert.match(result.error.issues[0]?.message ?? "", /pelo menos 3 caracteres/);
    }
  });

  it("rejeita sugestão com mais de 1000 caracteres", () => {
    const longText = "a".repeat(1001);
    const input = { content: longText };
    const result = suggestionSchema.safeParse(input);

    assert.equal(result.success, false);
    if (!result.success) {
      assert.match(result.error.issues[0]?.message ?? "", /mais de 1000 caracteres/);
    }
  });
});
