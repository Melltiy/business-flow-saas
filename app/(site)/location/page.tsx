import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Localização | Aura Lash & Beauty Studio",
  description: "Endereço e como chegar ao Aura Studio. Atendimento com hora marcada e total privacidade em São Paulo.",
};

const ADDRESS = "Alameda dos Jardins, 450 — Jardins, São Paulo — SP";
const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;

export default function Localizacao() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">

      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Localização</span>
      <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Como chegar ao studio</h1>
      <p className="mt-4 max-w-xl text-[#6A574E]">O atendimento é exclusivo com hora marcada, uma cliente por vez. Se você já tem horário agendado, confira as orientações de endereço e chegue com alguns minutinhos de antecedência.</p>

      <div className="mt-12 grid gap-10 md:grid-cols-2">

        <div className="flex flex-col gap-8 md:pt-8">

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Endereço</h2>
            <p className="mt-3 text-lg leading-relaxed text-[#241A16]">
              Edifício Jardins Prime<br />
              Alameda dos Jardins, 450 — Sala 42<br />
              São Paulo — SP
            </p>
            <p className="mt-2 text-sm text-[#82706A]">
              📍 Apenas 5 minutos a pé da estação de metrô.<br />
              Edifício com recepção, segurança e estacionamento conveniado.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a href={MAPS} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34]">Ver no mapa</a>
          </div>

        </div>

        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-md border border-[#EFD9CE] md:aspect-auto md:min-h-[480px]">
          <Image
            src="/studio-ambience.jpg"
            alt="Ambiente acolhedor e sala de atendimento do Aura Studio"
            fill
            className="object-cover object-center"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>

      </div>

                    <div id="redes" className="mt-16 scroll-mt-[140px] border-t border-[#EFD9CE] pt-10">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Acompanhe o dia a dia do studio</h2>

        <div className="mt-5 flex items-center">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram @auralashstudio"
            className="inline-flex items-center gap-2.5 rounded-full border border-[#EFD9CE] bg-[#FBF1EC] px-4 py-2 text-sm font-medium text-[#241A16] transition-colors hover:border-[#B06A47] hover:bg-[#F3DFD4] hover:text-[#8A4F34]"
          >
            <svg className="h-5 w-5 text-[#B06A47]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
            </svg>
            <span>@auralashstudio</span>
          </a>
        </div>
      </div>

    </section>
  );
}