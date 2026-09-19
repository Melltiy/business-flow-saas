import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { safeEqual, createToken } from "./auth";

describe("lib/auth — Validação e Segurança de Autenticação", () => {
  it("aceita credenciais idênticas", () => {
    const dummyInput = "credencial_ficticia_valida_123";
    const dummyExpected = "credencial_ficticia_valida_123";
    assert.equal(safeEqual(dummyInput, dummyExpected), true);
  });

  it("rejeita credenciais com senha incorreta de mesmo tamanho", () => {
    const dummyInput = "credencial_ficticia_errada_123";
    const dummyExpected = "credencial_ficticia_valida_123";
    assert.equal(safeEqual(dummyInput, dummyExpected), false);
  });

  it("rejeita com segurança credenciais de tamanhos diferentes sem estourar timingSafeEqual", () => {
    const dummyInput = "curta";
    const dummyExpected = "uma_senha_bem_mais_longa_ficticia";
    assert.equal(safeEqual(dummyInput, dummyExpected), false);
  });

  it("rejeita quando um dos lados é vazio", () => {
    assert.equal(safeEqual("", "senha_esperada"), false);
    assert.equal(safeEqual("senha_digitada", ""), false);
  });

  it("gera token de sessão válido com expiração futura", () => {
    const token = createToken(3600);
    assert.ok(token.includes("."));
    const [exp, mac] = token.split(".");
    assert.ok(Number(exp) > Date.now());
    assert.ok(mac.length > 0);
  });
});
