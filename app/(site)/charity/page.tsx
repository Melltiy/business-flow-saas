import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

export const metadata: Metadata = {
  title: "Caridade | Studio Flávia Viana",
  description: "Campanha do mês: traga doces e ganhe desconto. As doações vão para crianças atendidas por instituições religiosas parceiras.",
};

const PHONE = "5511999999999";

const balloons = [
  { color: "#F2765C", left: "5%", top: "12%", delay: "0s", scale: 1 },
  { color: "#F7C948", left: "18%", top: "42%", delay: "0.5s", scale: 0.75 },
  { color: "#EE6E8E", left: "78%", top: "10%", delay: "1s", scale: 0.9 },
  { color: "#F79A4E", left: "90%", top: "45%", delay: "1.5s", scale: 0.7 },
  { color: "#D9435E", left: "63%", top: "58%", delay: "2s", scale: 0.6 },
];

const confetti = [
  { left: "8%", top: "22%", color: "#F7C948", rotate: 20, shape: "bar" },
  { left: "14%", top: "68%", color: "#EE6E8E", rotate: -35, shape: "square" },
  { left: "26%", top: "18%", color: "#F79A4E", rotate: 12, shape: "dot" },
  { left: "31%", top: "72%", color: "#F2765C", rotate: 55, shape: "bar" },
  { left: "38%", top: "30%", color: "#FFB088", rotate: -20, shape: "square" },
  { left: "44%", top: "78%", color: "#F7C948", rotate: 40, shape: "dot" },
  { left: "52%", top: "16%", color: "#D9435E", rotate: -50, shape: "bar" },
  { left: "58%", top: "70%", color: "#F79A4E", rotate: 25, shape: "square" },
  { left: "66%", top: "28%", color: "#EE6E8E", rotate: -15, shape: "dot" },
  { left: "72%", top: "80%", color: "#F7C948", rotate: 60, shape: "bar" },
  { left: "84%", top: "22%", color: "#F2765C", rotate: -40, shape: "square" },
  { left: "94%", top: "70%", color: "#FFB088", rotate: 30, shape: "dot" },
  { left: "48%", top: "48%", color: "#F79A4E", rotate: -25, shape: "bar" },
  { left: "22%", top: "88%", color: "#D9435E", rotate: 15, shape: "dot" },
  { left: "88%", top: "88%", color: "#EE6E8E", rotate: -55, shape: "square" },
];

const steps = [
  { emoji: "🍬", title: "Traga um doce", desc: "Qualquer doce industrializado e lacrado. Pode ser um pacote de bala, um chocolate, um biscoito.", tone: "bg-[#FFE9E2] ring-[#F9C4B4]" },
  { emoji: "💄", title: "Faça seu serviço", desc: "Vale pra qualquer serviço do studio — cílios, sobrancelha, pele ou lábios.", tone: "bg-[#FFF3D6] ring-[#F5D98A]" },
  { emoji: "🎁", title: "Ganhe 10% off", desc: "O desconto entra na hora, e o doce vai direto pra caixa da campanha.", tone: "bg-[#FFE4EC] ring-[#F7B6C9]" },
];

function Balloon({ color, scale }: { color: string; scale: number }) {
  return (
    <svg width={48 * scale} height={78 * scale} viewBox="0 0 48 78" fill="none" aria-hidden="true">
      <ellipse cx="24" cy="24" rx="18" ry="23" fill={color} />
      <ellipse cx="17" cy="16" rx="5" ry="7" fill="#FFFFFF" opacity="0.35" />
      <path d="M24 46 l-4 6 h8 z" fill={color} />
      <path d="M24 52 q6 8 0 13 q-6 6 0 12" stroke={color} strokeOpacity="0.5" strokeWidth="1.5" fill="none" />
    </svg>
  );
}

export default function Charity() {
  if (!FEATURES.CHARITY) {
    notFound();
  }

  return (
    <>
      <div className="relative overflow-hidden bg-gradient-to-b from-[#FFEDD9] via-[#FFE0E0] to-[#FBF7F4] px-6 pb-20 pt-24">

        {confetti.map((c, i) => {
          const shape =
            c.shape === "bar" ? "h-4 w-1.5 rounded-full" :
            c.shape === "square" ? "h-2.5 w-2.5 rounded-[2px]" :
            "h-2 w-2 rounded-full";
          return (
            <span
              key={i}
              className={"pointer-events-none absolute opacity-80 " + shape}
              style={{ left: c.left, top: c.top, background: c.color, transform: "rotate(" + c.rotate + "deg)" }}
              aria-hidden="true"
            />
          );
        })}

        {balloons.map((b) => (
          <div
            key={b.color + b.left}
            className="pointer-events-none absolute animate-nudge"
            style={{ left: b.left, top: b.top, animationDelay: b.delay }}
            aria-hidden="true"
          >
            <Balloon color={b.color} scale={b.scale} />
          </div>
        ))}

        <div className="relative mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9435E]">Campanha do mês</span>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-[#241A16] md:text-5xl">Um doce seu vira o sorriso de uma criança.</h1>
          <p className="mt-5 text-lg text-[#6A574E]">Esse mês a campanha do studio é para as crianças. Traga um doce, ganhe desconto — e a gente entrega tudo junto no fim do mês.</p>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-6 py-16">

        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.title} className={"rounded-3xl p-8 text-center ring-1 " + step.tone}>
              <span className="text-4xl" aria-hidden="true">{step.emoji}</span>
              <h2 className="mt-4 font-serif text-xl text-[#241A16]">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6A574E]">{step.desc}</p>
            </article>
          ))}
        </div>

        <div className="mt-14 grid gap-10 rounded-3xl bg-[#FFF6EC] p-8 ring-1 ring-[#F5D98A] md:grid-cols-2 md:p-12">
          <div>
            <h2 className="font-serif text-2xl text-[#241A16]">Para onde vão as doações</h2>
            <p className="mt-4 leading-relaxed text-[#6A574E]">Tudo o que a gente arrecada é entregue a instituições religiosas parceiras, que fazem a distribuição direto com as famílias atendidas por elas.</p>
            <p className="mt-3 leading-relaxed text-[#6A574E]">[CONFIRMAR COM A FLÁVIA: nome da instituição, bairro e como ela recebe.]</p>
          </div>

          <div>
            <h2 className="font-serif text-2xl text-[#241A16]">Como funciona</h2>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[#6A574E]">
              <li>O desconto de 10% vale uma vez por atendimento.</li>
              <li>Não acumula com outras promoções.</li>
              <li>Só doces industrializados e lacrados, dentro da validade.</li>
              <li>A entrega acontece no último sábado do mês.</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 rounded-3xl bg-gradient-to-br from-[#F2765C] via-[#E0554F] to-[#C0503F] p-10 text-center text-[#FFF6F0]">
          <h2 className="font-serif text-2xl md:text-3xl">Bora participar?</h2>
          <p className="mx-auto mt-3 max-w-md text-[#FFF6F0]/90">Agenda seu horário e traz o doce no dia. Simples assim.</p>
          <a href={"https://wa.me/" + PHONE + "?text=" + encodeURIComponent("Oi Flávia! Quero participar da campanha de doação desse mês.")} className="mt-6 inline-block rounded-full bg-[#FFF6F0] px-6 py-3 text-sm font-medium text-[#C0503F] transition-transform hover:-translate-y-0.5">Quero participar</a>
        </div>

      </section>
    </>
  );
}