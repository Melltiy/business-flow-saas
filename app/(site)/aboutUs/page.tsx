import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Sobre | Studio Flávia Viana",
  description: "Conheça a Flávia Viana e o jeito de atender do studio: hora marcada, uma cliente por vez.",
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
    desc: "Se o seu cílio natural não aguenta o volume que você pediu, eu falo. Prefiro perder uma venda a entregar um resultado que vai te frustrar em duas semanas.",
  },
];

export default function About() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">

      <div className="grid gap-12 md:grid-cols-2 md:items-center">

        <div className="relative aspect-[4/5] overflow-hidden rounded-[200px_200px_24px_24px] shadow-lg border border-[#EFD9CE]">
          <Image
            src="/flavia.jpg"
            alt="Flávia Viana — Profissional Beauty"
            fill
            className="object-cover object-center"
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>

        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Sobre</span>
          <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Oi, eu sou a Flávia Viana.</h1>

          <p className="mt-5 text-lg leading-relaxed text-[#6A574E]">
            Tenho 25 anos, sou paraense, mãe e empreendedora em São Paulo.
          </p>

          <p className="mt-4 text-lg leading-relaxed text-[#6A574E]">
            Atuo como Profissional Beauty há 4 anos, com cursos, especializações e certificações na área da beleza.
          </p>
        </div>

      </div>

      <div className="mt-16 border-y border-[#EFD9CE] py-8">
        <div className="flex flex-wrap items-center justify-around gap-6 text-center">
          <div>
            <p className="font-serif text-3xl text-[#B06A47]">4 anos</p>
            <p className="mt-1 text-sm text-[#82706A]">como Profissional Beauty</p>
          </div>
          <div>
            <p className="font-serif text-3xl text-[#B06A47]">Qualificação</p>
            <p className="mt-1 text-sm text-[#82706A]">Cursos, especializações e certificações</p>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <h2 className="font-serif text-2xl text-[#241A16] md:text-3xl">Como eu trabalho</h2>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {values.map((value) => (
            <div key={value.title}>
              <h3 className="font-serif text-lg text-[#B06A47]">{value.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6A574E]">{value.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-16 rounded-3xl bg-[#FBF1EC] p-8 text-center ring-1 ring-[#EFD9CE] md:p-12">
        <h2 className="font-serif text-2xl text-[#241A16]">Vamos marcar o seu horário?</h2>
        <p className="mx-auto mt-3 max-w-md text-[#6A574E]">Me chama no WhatsApp que a gente escolhe junto o que combina com você.</p>
        <a href={"https://wa.me/" + PHONE} className="mt-6 inline-block rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34]">Falar com a Flávia</a>
      </div>

    </section>
  );
}