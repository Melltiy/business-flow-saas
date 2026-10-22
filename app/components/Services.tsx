const categories = [
  {
    name: "Cílios",
    items: [
      { name: "Fox", desc: "Efeito delineado e alongado" },
      { name: "Volume light", desc: "Leques leves, efeito suave" },
      { name: "Volume brasileiro", desc: "Fios em Y, preenche falhas" },
      { name: "Volume russo", desc: "Leques densos, volume marcante" },
      { name: "Volume egípcio", desc: "Fios em W, leveza e densidade" },
    ],
  },
  {
    name: "SOBRANCELHAS & FACIAL",
    items: [
      { name: "Design de sobrancelha", desc: "Mapeado pro seu rosto" },
      { name: "Design com henna", desc: "Preenche e marca o desenho" },
      { name: "Remoção de cravos", desc: "Limpeza profunda e extração" },
      { name: "Limpeza de pele", desc: "Higienização e revitalização" },
    ],
  },
];

export default function Services() {
  return (
    <section id="tratamentos" className="mx-auto w-full max-w-6xl px-6 py-20 text-center">
      <h2 className="font-serif text-3xl text-[#241A16] md:text-4xl">Nossos tratamentos</h2>
      <p className="mx-auto mt-3 max-w-4xl text-balance text-[#8C6E78]">Cada rosto pede um cuidado diferente. Mergulhe nessa experiência e, juntas, vamos descobrir o tratamento ideal para realçar a sua beleza e valorizar o que você tem de único.</p>

      {categories.map((category) => (
        <div key={category.name} className="mt-14">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C05C74]">{category.name}</h3>

          <div className="mx-auto mt-5 grid max-w-4xl grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {category.items.map((item) => (
              <article key={item.name}>
                <div className="aspect-square rounded-xl bg-gradient-to-br from-[#F9E4E8] to-[#E9CAD1]" />
                <h4 className="mt-2 text-sm font-medium text-[#241A16]">{item.name}</h4>
                <p className="text-xs leading-snug text-[#8C6E78]">{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}