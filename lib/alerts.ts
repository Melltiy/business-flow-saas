import Swal from "sweetalert2";

export const STORAGE_KEY_SKIP_DELETE_SINGLE = "flavia_studio_skip_confirm_delete_single";

export type ExclusaoTipo = "single" | "bulk";

/**
 * Verifica se a confirmação de exclusão deve ser pulada.
 * Apenas exclusões do tipo "single" (individuais) podem ser silenciadas,
 * mantendo a proteção contra exclusões em massa acidentais ("bulk").
 */
export function devePularConfirmacao(
  tipo: ExclusaoTipo = "single",
  storage: Storage | null = typeof window !== "undefined" ? window.localStorage : null
): boolean {
  if (tipo !== "single" || !storage) return false;
  try {
    return storage.getItem(STORAGE_KEY_SKIP_DELETE_SINGLE) === "true";
  } catch {
    return false;
  }
}

/**
 * Salva a preferência do usuário de não exibir mais confirmação para exclusões pontuais.
 */
export function salvarSilenciamentoExclusao(
  tipo: ExclusaoTipo = "single",
  storage: Storage | null = typeof window !== "undefined" ? window.localStorage : null
): void {
  if (tipo !== "single" || !storage) return;
  try {
    storage.setItem(STORAGE_KEY_SKIP_DELETE_SINGLE, "true");
  } catch {
    // Ignora se localStorage estiver inacessível (ex: navegação privada restrita)
  }
}

/**
 * Remove a preferência salva, voltando a exibir o modal de confirmação.
 */
export function limparSilenciamentoExclusao(
  storage: Storage | null = typeof window !== "undefined" ? window.localStorage : null
): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY_SKIP_DELETE_SINGLE);
  } catch {
    // Ignora
  }
}

/**
 * 1. sucesso(titulo)
 * - Toast no canto superior direito (position: "top-end")
 * - icon: "success"
 * - Sem botão de confirmação
 * - Fecha sozinho em 1500ms
 */
export function sucesso(titulo: string): void {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: titulo,
    showConfirmButton: false,
    timer: 1500,
    timerProgressBar: true,
  });
}

/**
 * aviso(titulo)
 * - Toast no canto superior direito (position: "top-end")
 * - icon: "warning"
 * - Sem botão de confirmação
 * - Fecha sozinho em 3000ms
 */
export function aviso(titulo: string): void {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "warning",
    title: titulo,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
}

/**
 * 2. erro(titulo, texto)
 * - Modal central
 * - icon: "error"
 * - Título e texto vindos dos parâmetros
 * - Botão de fechar
 */
export async function erro(titulo: string, texto?: string): Promise<void> {
  await Swal.fire({
    icon: "error",
    title: titulo,
    text: texto,
    confirmButtonText: "Fechar",
    confirmButtonColor: "#B06A47",
  });
}

/**
 * 3. confirmarExclusao(titulo, texto, tipo?)
 * - Modal central, icon: "warning"
 * - Dois botões: confirmar e cancelar, com reverseButtons: true
 * - Textos dos botões em português
 * - Retorna true/false conforme a escolha
 * - Precisa ter um checkbox "Não mostrar novamente" (para exclusão pontual)
 * - Quando marcado, as próximas exclusões não exibem o modal e são confirmadas direto
 */
export async function confirmarExclusao(
  titulo: string,
  texto?: string,
  tipo: ExclusaoTipo = "single"
): Promise<boolean> {
  // Se estiver no browser e o usuário optou por não ver mais confirmações individuais
  if (devePularConfirmacao(tipo)) {
    return true;
  }

  const result = await Swal.fire({
    title: titulo,
    text: texto,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sim, excluir",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    confirmButtonColor: "#B06A47",
    cancelButtonColor: "#82706A",
    ...(tipo === "single"
      ? {
          input: "checkbox" as const,
          inputPlaceholder: "Não mostrar novamente",
          inputValue: 0,
        }
      : {}),
  });

  if (result.isConfirmed) {
    if (tipo === "single" && result.value) {
      salvarSilenciamentoExclusao(tipo);
    }
    return true;
  }

  return false;
}
