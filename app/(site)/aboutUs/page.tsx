import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Sobre | Aura Lash & Beauty Studio",
  description: "Conheça o Aura Studio e nosso atendimento exclusivo: visagismo do olhar, hora marcada e cuidado individual.",
};

const PHONE = "5511999999999";

const values = [
  {
    title: "Uma cliente por vez",
    desc: "Nada de fila nem revezamento. O horário é seu do começo ao fim, e a gente conversa sem pressa antes de começar.",
  },
  {
    title: "O seu rosto manda",
    desc: "Cada aplicação sai do formato do seu olho, da sua rotina e do quanto você quer que apareça. Não existe modelo padrão aqui.",
  },
  {
    title: "Honestidade antes da venda",
    desc: "Se o seu cílio natural não aguenta o volume que você pediu, eu falo. Priorizamos sempre a saúde e a preservação dos seus fios.",
  },
];

export default function About() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">

      <div className="grid gap-12 md:grid-cols-2 md:items-center">

        <div className="relative aspect-[4/5] overflow-hidden rounded-[200px_200px_24px_24px] shadow-lg border border-[#F1D6DC]">
          <Image
            src="/lash-specialist.jpg"
            alt="Especialista em Lash Design — Aura Studio"
            fill
            className="object-cover object-center"
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>

        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C05C74]">Sobre</span>
          <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Oi, seja bem-vinda ao Aura Studio.</h1>

          <p className="mt-5 text-lg leading-relaxed text-[#73565F]">
            Somos um estúdio boutique especializado em extensão de cílios, visagismo do olhar e tratamentos faciais.
          </p>

          <p className="mt-4 text-lg leading-relaxed text-[#73565F]">
            Atuamos com técnicas modernas, certificações de alto padrão e produtos dermatologicamente testados para entregar um resultado natural, duradouro e com máxima segurança.
          </p>
        </div>

      </div>

      <div className="mt-16 border-y border-[#F1D6DC] py-8">
        <div className="flex flex-wrap items-center justify-around gap-6 text-center">
          <div>
            <p className="font-serif text-3xl text-[#C05C74]">4+ anos</p>
            <p className="mt-1 text-sm text-[#8C6E78]">de experiência em Lash Design</p>
          </div>
          <div>
            <p className="font-serif text-3xl text-[#C05C74]">Certificações</p>
            <p className="mt-1 text-sm text-[#8C6E78]">Especializações e técnicas avançadas</p>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <h2 className="font-serif text-2xl text-[#241A16] md:text-3xl">Como trabalhamos</h2>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {values.map((value) => (
            <div key={value.title}>
              <h3 className="font-serif text-lg text-[#C05C74]">{value.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#73565F]">{value.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-16 rounded-3xl bg-[#FAF0F3] p-8 text-center ring-1 ring-[#F1D6DC] md:p-12">
        <h2 className="font-serif text-2xl text-[#241A16]">Vamos marcar o seu horário?</h2>
        <p className="mx-auto mt-3 max-w-md text-[#73565F]">Me chama no WhatsApp que a gente escolhe junto o que combina com você.</p>
        <a href={"https://wa.me/" + PHONE} className="mt-6 inline-block rounded-full bg-[#C05C74] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#A8445B]">Agendar no WhatsApp</a>
      </div>

    </section>
  );
}