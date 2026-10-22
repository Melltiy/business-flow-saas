import { z } from "zod";
import { getSupabaseAdmin } from "./supabaseAdmin";
import { requireLogin } from "./auth";

export interface SuggestionItem {
  id: string;
  content: string;
  createdAt: string;
}

export const suggestionSchema = z.object({
  content: z
    .string()
    .trim()
    .min(3, "A sugestão deve ter pelo menos 3 caracteres.")
    .max(1000, "A sugestão não pode ter mais de 1000 caracteres."),
});

/**
 * Salva uma nova sugestão anônima no banco de dados.
 * Valida a entrada com Zod antes de tocar o banco.
 */
export async function saveSuggestion(rawContent: string): Promise<{ success: boolean; error?: string }> {
  const parsed = suggestionSchema.safeParse({ content: rawContent });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { success: false, error: "Serviço temporariamente indisponível. Tente novamente mais tarde." };
  }

  try {
    const { error } = await supabase.from("suggestions").insert({
      content: parsed.data.content,
    });

    if (error) {
      console.error("Erro interno ao persistir sugestão no Supabase");
      return { success: false, error: "Não foi possível registrar sua sugestão agora. Tente mais tarde." };
    }

    return { success: true };
  } catch {
    console.error("Exceção ao persistir sugestão");
    return { success: false, error: "Ocorreu uma instabilidade momentânea. Tente novamente mais tarde." };
  }
}

/**
 * Consulta todas as sugestões registradas.
 * Protegido com requireLogin() como primeira instrução.
 */
export async function getSuggestions(): Promise<SuggestionItem[]> {
  await requireLogin();

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("suggestions")
      .select("id, content, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Erro interno ao consultar sugestões no Supabase");
      return [];
    }

    if (!data) return [];

    return data.map((item) => ({
      id: item.id,
      content: item.content,
      createdAt: item.created_at,
    }));
  } catch {
    console.error("Exceção ao consultar sugestões");
    return [];
  }
}

/**
 * Exclui uma sugestão pelo ID.
 * Protegido com requireLogin() como primeira instrução.
 */
export async function deleteSuggestion(id: string): Promise<{ success: boolean; error?: string }> {
  await requireLogin();

  if (!id || typeof id !== "string") {
    return { success: false, error: "Identificador inválido." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { success: false, error: "Serviço indisponível." };
  }

  try {
    const { error } = await supabase.from("suggestions").delete().eq("id", id);
    if (error) {
      console.error("Erro interno ao excluir sugestão");
      return { success: false, error: "Não foi possível excluir o comentário." };
    }
    return { success: true };
  } catch {
    console.error("Exceção ao excluir sugestão");
    return { success: false, error: "Ocorreu um erro ao excluir." };
  }
}
