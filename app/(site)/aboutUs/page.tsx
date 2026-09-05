import type { Metadata } from "next";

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

        <div className="aspect-[4/5] rounded-[200px_200px_24px_24px] bg-gradient-to-br from-[#EFDFD5] to-[#C99C82]" />

        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Sobre</span>
          <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Oi, eu sou a Flávia.</h1>

          <p className="mt-5 text-lg leading-relaxed text-[#6A574E]">[ESPAÇO PARA A FLÁVIA: como você começou nessa profissão? O que te fez escolher cílios? Escreve do seu jeito, em primeira pessoa — 3 ou 4 linhas.]</p>

          <p className="mt-4 text-lg leading-relaxed text-[#6A574E]">[ESPAÇO PARA A FLÁVIA: o que você mais gosta no trabalho, ou o que uma cliente sente saindo daqui.]</p>
        </div>

      </div>

      <div className="mt-16 grid gap-6 border-y border-[#EFD9CE] py-10 sm:grid-cols-3">
        <div>
          <p className="font-serif text-3xl text-[#B06A47]">[__] anos</p>
          <p className="mt-1 text-sm text-[#82706A]">de profissão</p>
        </div>
        <div>
          <p className="font-serif text-3xl text-[#B06A47]">[___]</p>
          <p className="mt-1 text-sm text-[#82706A]">clientes atendidas</p>
        </div>
        <div>
          <p className="font-serif text-3xl text-[#B06A47]">[___]</p>
          <p className="mt-1 text-sm text-[#82706A]">alunas formadas</p>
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