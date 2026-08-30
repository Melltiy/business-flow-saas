"use client";

import { useState } from "react";

const PHONE = "5511999999999";

export default function Suggestion() {
  const [text, setText] = useState("");

  const link = `https://wa.me/${PHONE}?text=${encodeURIComponent(
    `Oi Flávia! Tenho uma sugestão de serviço: ${text}`
  )}`;

  return (
    <section className="mx-auto max-w-6xl px-6 pb-24 pt-2 md:pt-20">

      <h2 className="hidden text-center font-serif text-3xl text-[#241A16] md:block md:text-4xl">Tem alguma sugestão pessoal?</h2>

      <div className="rounded-3xl bg-[#FBF1EC] p-8 ring-1 ring-[#EFD9CE] md:mt-10 md:p-14">

        <h2 className="mb-8 text-center font-serif text-2xl text-[#241A16] md:hidden">Tem alguma sugestão pessoal?</h2>

        <div className="grid gap-10 md:grid-cols-2">

          <div className="flex flex-col justify-start">
            <p className="max-w-sm text-xl leading-relaxed text-[#6A574E]">Quer um serviço de estética facial que a gente ainda não faz? Conta pra gente — a sua ideia pode virar o próximo tratamento do studio.</p>
          </div>

          <div className="flex flex-col gap-4">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="Escreva aqui a sua sugestão..." className="w-full resize-none rounded-2xl border border-[#EFD9CE] bg-white p-4 text-sm text-[#241A16] outline-none placeholder:text-[#B7A79F] focus:border-[#B06A47] focus:ring-2 focus:ring-[#B06A47]/25" />

            <button type="button" disabled={!text.trim()} onClick={() => window.open(link, "_blank")} className="w-full rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34] disabled:cursor-not-allowed disabled:bg-[#D6BCAC]">Enviar sugestão</button>
          </div>

        </div>
      </div>
    </section>
  );
}