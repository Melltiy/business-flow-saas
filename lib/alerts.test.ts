import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  devePularConfirmacao,
  salvarSilenciamentoExclusao,
  limparSilenciamentoExclusao,
  STORAGE_KEY_SKIP_DELETE_SINGLE,
  sucesso,
  aviso,
  erro,
  confirmarExclusao,
} from "./alerts";

// Mock minimalista de Storage para ambiente de testes Node.js
class MockStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe("lib/alerts — Preferência de confirmação de exclusão (granular)", () => {
  test("por padrão, não pula confirmação nem para single nem para bulk", () => {
    const storage = new MockStorage();
    assert.equal(devePularConfirmacao("single", storage), false);
    assert.equal(devePularConfirmacao("bulk", storage), false);
  });

  test("quando silenciamento é salvo para single, pula confirmação apenas de single", () => {
    const storage = new MockStorage();
    salvarSilenciamentoExclusao("single", storage);

    // Single deve ser pulado
    assert.equal(devePularConfirmacao("single", storage), true);
    assert.equal(storage.getItem(STORAGE_KEY_SKIP_DELETE_SINGLE), "true");

    // Bulk (exclusão em massa) NUNCA deve ser pulado (proteção granular)
    assert.equal(devePularConfirmacao("bulk", storage), false);
  });

  test("tentativa de silenciar bulk não altera a flag nem silencia bulk", () => {
    const storage = new MockStorage();
    salvarSilenciamentoExclusao("bulk", storage);

    assert.equal(storage.getItem(STORAGE_KEY_SKIP_DELETE_SINGLE), null);
    assert.equal(devePularConfirmacao("bulk", storage), false);
  });

  test("limparSilenciamentoExclusao restaura o estado padrão de confirmação", () => {
    const storage = new MockStorage();
    salvarSilenciamentoExclusao("single", storage);
    assert.equal(devePularConfirmacao("single", storage), true);

    limparSilenciamentoExclusao(storage);
    assert.equal(devePularConfirmacao("single", storage), false);
    assert.equal(storage.getItem(STORAGE_KEY_SKIP_DELETE_SINGLE), null);
  });

  test("resiliente a storage nulo ou inacessível", () => {
    assert.equal(devePularConfirmacao("single", null), false);
    assert.doesNotThrow(() => salvarSilenciamentoExclusao("single", null));
    assert.doesNotThrow(() => limparSilenciamentoExclusao(null));

    // Storage com erro (ex: quota exceeded ou security blocked)
    const errorStorage = {
      getItem() {
        throw new Error("Access denied");
      },
      setItem() {
        throw new Error("Access denied");
      },
      removeItem() {
        throw new Error("Access denied");
      },
      clear() {},
      key() {
        return null;
      },
      length: 0,
    } as Storage;

    assert.equal(devePularConfirmacao("single", errorStorage), false);
    assert.doesNotThrow(() => salvarSilenciamentoExclusao("single", errorStorage));
  });

  test("funções públicas do wrapper estão definidas", () => {
    assert.equal(typeof sucesso, "function");
    assert.equal(typeof aviso, "function");
    assert.equal(typeof erro, "function");
    assert.equal(typeof confirmarExclusao, "function");
  });
});
