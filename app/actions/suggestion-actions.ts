"use server";

import { revalidatePath } from "next/cache";
import { saveSuggestion, getSuggestions, deleteSuggestion } from "@/lib/db-suggestions";

export async function sendSuggestionAction(content: string) {
  const result = await saveSuggestion(content);
  if (result.success) {
    revalidatePath("/admin");
  }
  return result;
}

export async function fetchAdminSuggestionsAction() {
  return await getSuggestions();
}

export async function deleteAdminSuggestionAction(id: string) {
  const result = await deleteSuggestion(id);
  if (result.success) {
    revalidatePath("/admin");
  }
  return result;
}
