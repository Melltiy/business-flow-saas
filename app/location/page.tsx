import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Visite-nos | Studio Flávia Viana",
  description: "Endereço e horários do Studio Flávia Viana na Vila Madalena, São Paulo.",
};

const schedule = [
  { day: "Terça a sexta", hours: "09h às 19h" },
  { day: "Sábado", hours: "09h às 16h" },
  { day: "Domingo e segunda", hours: "Fechado" },
];

const ADDRESS = "Rua Harmonia, 421 — Sala 12, Vila Madalena, São Paulo — SP";
const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;

export default function VisiteNos() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">

      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Visite-nos</span>
      <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Onde e quando a gente te espera</h1>
      <p className="mt-4 max-w-xl text-[#6A574E]">Atendimento com hora marcada, uma cliente por vez. Chegue uns 5 minutinhos antes pra gente conversar sem pressa.</p>

      <div className="mt-12 grid gap-10 md:grid-cols-2">

        <div className="flex flex-col gap-8">

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Endereço</h2>
            <p className="mt-3 text-lg leading-relaxed text-[#241A16]">Rua Harmonia, 421 — Sala 12<br />Vila Madalena, São Paulo — SP<br />CEP 05435-000</p>
            <p className="mt-2 text-sm text-[#82706A]">Prédio comercial bege, ao lado da padaria da esquina.</p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Horários</h2>
            <ul className="mt-3 divide-y divide-[#EFD9CE]">
              {schedule.map((item) => (
                <li key={item.day} className="flex justify-between py-3 text-[#241A16]">
                  <span>{item.day}</span>
                  <span className="tabular-nums text-[#6A574E]">{item.hours}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <a href={MAPS} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34]">Ver no mapa</a>
            <a href="https://wa.me/5511999999999" className="rounded-full border border-[#E3D2C8] px-6 py-3 text-sm text-[#241A16] transition-colors hover:border-[#B06A47] hover:text-[#B06A47]">Agendar pelo WhatsApp</a>
          </div>

        </div>

        <div className="aspect-[4/5] rounded-3xl bg-gradient-to-br from-[#EFDFD5] to-[#C99C82] md:aspect-auto md:min-h-[480px]" />

      </div>

                    <div id="redes" className="mt-16 scroll-mt-[140px] border-t border-[#EFD9CE] pt-10">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Nossas redes sociais</h2>

        <div className="mt-5 flex items-center gap-6">
          <a href="https://instagram.com/studioflaviaviana" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-[#82706A] transition-colors hover:text-[#B06A47]">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
            </svg>
          </a>

          <a href="https://facebook.com/studioflaviaviana" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-[#82706A] transition-colors hover:text-[#B06A47]">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.2-1.5 1.5-1.5h1.7V4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V10H7.6v3h2.7v8h3.2z" />
            </svg>
          </a>

          <a href="https://x.com/studioflaviaviana" target="_blank" rel="noopener noreferrer" aria-label="X" className="text-[#82706A] transition-colors hover:text-[#B06A47]">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.5 3h3l-6.6 7.6L21.8 21h-6l-4.7-6.1L5.7 21h-3l7-8-6.7-10h6.1l4.3 5.7L17.5 3z" />
            </svg>
          </a>
        </div>
      </div>

    </section>
  );
}