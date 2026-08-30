import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-6 py-32 text-center">
      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Em construção</span>

      <h1 className="mt-4 font-serif text-3xl text-[#241A16] md:text-4xl">Essa página ainda está sendo preparada.</h1>

      <p className="mt-4 max-w-md text-[#82706A]">Estamos finalizando os detalhes. Enquanto isso, dá uma olhada nos tratamentos ou fale com a gente pelo WhatsApp.</p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34]">Voltar ao início</Link>
        <a href="https://wa.me/5511999999999" className="rounded-full border border-[#E3D2C8] px-6 py-3 text-sm text-[#241A16] transition-colors hover:border-[#B06A47] hover:text-[#B06A47]">Falar no WhatsApp</a>
      </div>
    </section>
  );
}