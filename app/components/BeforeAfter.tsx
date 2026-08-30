import ZoomImage from "./ZoomImage";

const cases = [
  { name: "Volume brasileiro" },
  { name: "Brow lamination" },
  { name: "Design com henna" },
  { name: "Volume russo" },
  { name: "Kim Kardashian" },
  { name: "Limpeza de pele" },
];

export default function BeforeAfter() {
  return (
    <section id="antes-e-depois" className="scroll-mt-[var(--header-h)]">

      <div className="w-full bg-[#B06A47] py-5 text-center">
        <h2 className="font-serif text-2xl tracking-wide text-[#FFF6F0] md:text-3xl">Antes e depois</h2>
      </div>

      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((item) => (
            <article key={item.name}>
              <div className="flex gap-3">
                <figure className="flex-1">
                  <ZoomImage src="/capa-hq.webp" alt="Antes da aplicação" className="aspect-[3/4] rounded-t-full" />
                  <figcaption className="mt-2 text-center text-[0.7rem] uppercase tracking-[0.15em] text-[#82706A]">Antes</figcaption>
                </figure>

                <figure className="flex-1">
                  <ZoomImage src="/capa-hq.webp" alt="Depois da aplicação" className="aspect-[3/4] rounded-t-full" />
                  <figcaption className="mt-2 text-center text-[0.7rem] uppercase tracking-[0.15em] text-[#82706A]">Depois</figcaption>
                </figure>
              </div>

              <h3 className="mt-4 text-center text-sm font-medium text-[#241A16]">{item.name}</h3>
            </article>
          ))}
        </div>
      </div>

    </section>
  );
}