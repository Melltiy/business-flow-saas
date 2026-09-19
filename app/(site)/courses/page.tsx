import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

export const metadata: Metadata = {
  title: "Cursos | Studio Flávia Viana",
  description: "Cursos de extensão de cílios e design de sobrancelhas com a Flávia Viana, em São Paulo. Turmas reduzidas e kit incluso.",
};

const PHONE = "5511999999999";

const courses = [
  {
    level: "Do zero",
    title: "Formação em extensão de cílios",
    desc: "Curso completo para quem quer começar na profissão. Teoria, prática em modelo real e orientação de como precificar e captar as primeiras clientes.",
    duration: "2 dias · 16h",
    format: "Presencial · até 4 alunas",
    price: "1.890",
    includes: ["Kit profissional completo", "Certificado", "Apostila digital", "30 dias de suporte no WhatsApp"],
    featured: true,
  },
  {
    level: "Aperfeiçoamento",
    title: "Volume russo",
    desc: "Para quem já aplica e quer dominar leques densos, com técnica de fechamento e mapeamento avançado.",
    duration: "1 dia · 8h",
    format: "Presencial · até 4 alunas",
    price: "890",
    includes: ["Material de prática", "Certificado", "15 dias de suporte"],
    featured: false,
  },
  {
    level: "Aperfeiçoamento",
    title: "Brow lamination & design",
    desc: "Técnica de alinhamento de fios, visagismo e coloração. Ideal pra somar serviço no seu menu.",
    duration: "1 dia · 6h",
    format: "Presencial · até 4 alunas",
    price: "790",
    includes: ["Kit de produtos", "Certificado", "Apostila digital"],
    featured: false,
  },
  {
    level: "Individual",
    title: "Mentoria 1 a 1",
    desc: "Sessão particular pra destravar o que está travando: técnica, velocidade, retenção ou posicionamento do seu studio.",
    duration: "3h",
    format: "Presencial ou online",
    price: "450",
    includes: ["Plano de ação personalizado", "Gravação da sessão"],
    featured: false,
  },
];

export default function Courses() {
  if (!FEATURES.COURSES) {
    notFound();
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">

      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Cursos</span>
      <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Aprenda com quem faz todo dia</h1>
      <p className="mt-4 max-w-xl text-[#6A574E]">Turmas de no máximo 4 alunas, prática em modelo real e suporte depois que o curso acaba. Porque sair da aula sabendo aplicar é o mínimo — o difícil é o que vem depois.</p>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {courses.map((course) => {
          const card = course.featured
            ? "bg-gradient-to-br from-[#BE7B5E] to-[#7E4830] text-[#FFF6F0]"
            : "bg-[#FBF1EC] text-[#241A16] ring-1 ring-[#EFD9CE]";

          const badge = course.featured
            ? "bg-[#FFF6F0]/20 text-[#FFF6F0]"
            : "bg-[#EFD9CE] text-[#8A4F34]";

          const body = course.featured ? "text-[#FFF6F0]/90" : "text-[#6A574E]";
          const meta = course.featured ? "text-[#FFF6F0]/70" : "text-[#B7A79F]";
          const line = course.featured ? "border-[#FFF6F0]/25" : "border-[#EFD9CE]";
          const price = course.featured ? "text-[#FFF6F0]" : "text-[#B06A47]";

          const button = course.featured
            ? "bg-[#FFF6F0] text-[#8A4F34] hover:bg-white"
            : "bg-[#B06A47] text-[#FFF6F0] hover:bg-[#8A4F34]";

          const waLink =
            "https://wa.me/" +
            PHONE +
            "?text=" +
            encodeURIComponent('Oi Flávia! Quero saber mais sobre o curso "' + course.title + '".');

          return (
            <article key={course.title} className={"flex flex-col rounded-3xl p-8 " + card}>

              <span className={"self-start rounded-full px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.15em] " + badge}>{course.level}</span>

              <h2 className="mt-4 font-serif text-2xl">{course.title}</h2>

              <p className={"mt-3 text-sm leading-relaxed " + body}>{course.desc}</p>

              <div className={"mt-5 flex flex-wrap gap-x-5 gap-y-1 text-xs uppercase tracking-wider " + meta}>
                <span>{course.duration}</span>
                <span>{course.format}</span>
              </div>

              <ul className={"mt-5 flex-1 space-y-1.5 border-t pt-5 text-sm " + line + " " + body}>
                {course.includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <div className={"mt-6 flex items-end justify-between gap-4 border-t pt-5 " + line}>
                <div>
                  <p className={"text-xs uppercase tracking-wider " + meta}>Investimento</p>
                  <p className={"font-serif text-2xl tabular-nums " + price}>R$ {course.price}</p>
                </div>

                <a href={waLink} className={"rounded-full px-5 py-2.5 text-sm font-medium transition-colors " + button}>Quero saber mais</a>
              </div>

            </article>
          );
        })}
      </div>

      <p className="mt-10 max-w-2xl text-xs leading-relaxed text-[#B7A79F]">Turmas abrem conforme lotação mínima. Parcelamento em até 6x no cartão. Datas e disponibilidade pelo WhatsApp.</p>

    </section>
  );
}