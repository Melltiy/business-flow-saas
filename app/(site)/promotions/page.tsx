import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

export const metadata: Metadata = {
  title: "Promoções | Studio Flávia Viana",
  description: "Promoções e combos do mês no Studio Flávia Viana — cílios, sobrancelhas e estética facial em São Paulo.",
};

const PHONE = "5511999999999";

const promos = [
  {
    tag: "Primeira vez",
    title: "20% off na sua estreia",
    desc: "É a sua primeira vez aqui? O primeiro serviço sai com 20% de desconto, qualquer que seja ele.",
    valid: "Até 30 de setembro",
    featured: true,
  },
  {
    tag: "Indicação",
    title: "Traga uma amiga",
    desc: "Indicou e ela veio? As duas ganham R$ 30 de desconto no próximo atendimento.",
    valid: "Sem prazo",
    featured: false,
  },
  {
    tag: "Combo",
    title: "Olhar completo",
    desc: "Volume brasileiro + design de sobrancelha por R$ 230 (em vez de R$ 260).",
    valid: "Até 30 de setembro",
    featured: false,
  },
  {
    tag: "Terça",
    title: "Manutenção com 15% off",
    desc: "Toda terça, a manutenção de cílios sai com desconto. A agenda costuma estar mais livre também.",
    valid: "Toda terça-feira",
    featured: false,
  },
  {
    tag: "Aniversário",
    title: "Seu mês, seu mimo",
    desc: "Aniversariantes do mês ganham hydra gloss de cortesia junto com qualquer serviço.",
    valid: "No mês do aniversário",
    featured: false,
  },
];

export default function Promocoes() {
  if (!FEATURES.PROMOTIONS) {
    notFound();
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">

      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Promoções</span>
      <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">O que está rolando esse mês</h1>
      <p className="mt-4 max-w-xl text-[#6A574E]">As promoções mudam todo mês. Vale dar uma olhada antes de agendar — às vezes o que você quer está com desconto.</p>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {promos.map((promo) => {
          const card = promo.featured
            ? "bg-gradient-to-br from-[#BE7B5E] to-[#7E4830] text-[#FFF6F0]"
            : "bg-[#FBF1EC] text-[#241A16] ring-1 ring-[#EFD9CE]";

          const badge = promo.featured
            ? "bg-[#FFF6F0]/20 text-[#FFF6F0]"
            : "bg-[#EFD9CE] text-[#8A4F34]";

          const body = promo.featured ? "text-[#FFF6F0]/90" : "text-[#6A574E]";
          const meta = promo.featured ? "text-[#FFF6F0]/70" : "text-[#B7A79F]";

          const button = promo.featured
            ? "bg-[#FFF6F0] text-[#8A4F34] hover:bg-white"
            : "bg-[#B06A47] text-[#FFF6F0] hover:bg-[#8A4F34]";

          const waLink =
            "https://wa.me/" +
            PHONE +
            "?text=" +
            encodeURIComponent('Oi Flávia! Quero aproveitar a promoção "' + promo.title + '".');

          return (
            <article key={promo.title} className={"flex flex-col rounded-3xl p-7 " + card}>
              <span className={"self-start rounded-full px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.15em] " + badge}>{promo.tag}</span>

              <h2 className="mt-4 font-serif text-2xl">{promo.title}</h2>

              <p className={"mt-3 flex-1 text-sm leading-relaxed " + body}>{promo.desc}</p>

              <p className={"mt-5 text-xs uppercase tracking-wider " + meta}>{promo.valid}</p>

              <a href={waLink} className={"mt-5 rounded-full px-5 py-2.5 text-center text-sm font-medium transition-colors " + button}>Quero essa</a>
            </article>
          );
        })}
      </div>

      <p className="mt-10 max-w-2xl text-xs leading-relaxed text-[#B7A79F]">Promoções não são cumulativas entre si. Sujeitas à disponibilidade de agenda. Em caso de dúvida, chama no WhatsApp.</p>

    </section>
  );
}