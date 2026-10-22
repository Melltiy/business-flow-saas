"use client";

import { useState, useTransition } from "react";
import { sendSuggestionAction } from "@/app/actions/suggestion-actions";
import { sucesso, erro } from "@/lib/alerts";

export default function Suggestion() {
  const [text, setText] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isPending) return;

    startTransition(async () => {
      const res = await sendSuggestionAction(trimmed);
      if (res.success) {
        sucesso("Obrigada! Sua sugestão foi enviada com sucesso.");
        setText("");
      } else {
        erro("Não foi possível enviar", res.error || "Tente novamente mais tarde.");
      }
    });
  };

  return (
    <section className="mx-auto max-w-6xl px-6 pb-24 pt-2 md:pt-20">
      <h2 className="hidden text-center font-serif text-3xl text-[#241A16] md:block md:text-4xl">Tem alguma sugestão pessoal?</h2>

      <div className="rounded-3xl bg-[#FAF0F3] p-8 ring-1 ring-[#F1D6DC] md:mt-10 md:p-14">
        <h2 className="mb-8 text-center font-serif text-2xl text-[#241A16] md:hidden">Tem alguma sugestão pessoal?</h2>

        <div className="grid gap-10 md:grid-cols-2">
          <div className="flex flex-col justify-start">
            <p className="max-w-sm text-xl leading-relaxed text-[#73565F]">
              Quer um serviço ou tratamento que a gente ainda não faz? Conta pra gente — a sua ideia pode virar o próximo serviço do studio.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              disabled={isPending}
              placeholder="Escreva aqui a sua sugestão..."
              className="w-full resize-none rounded-2xl border border-[#F1D6DC] bg-white p-4 text-sm text-[#241A16] outline-none placeholder:text-[#C4A6AF] focus:border-[#C05C74] focus:ring-2 focus:ring-[#C05C74]/25 disabled:bg-[#FAF0F3]"
            />

            <button
              type="button"
              disabled={!text.trim() || isPending}
              onClick={handleSend}
              className="w-full rounded-full bg-[#C05C74] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#A8445B] disabled:cursor-not-allowed disabled:bg-[#E5BAC5]"
            >
              {isPending ? "Enviando..." : "Enviar sugestão"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}