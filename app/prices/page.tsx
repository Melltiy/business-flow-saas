import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Valores | Studio Flávia Viana",
  description: "Tabela de valores dos serviços de cílios, sobrancelhas e estética facial do Studio Flávia Viana.",
};

const categories = [
  {
    name: "Cílios",
    items: [
      { name: "Fio a fio", desc: "Um fio para cada cílio natural", time: "2h", price: "150" },
      { name: "Volume light", desc: "Leques leves, efeito suave", time: "2h", price: "170" },
      { name: "Volume brasileiro", desc: "Fios em Y, preenche as falhas", time: "2h30", price: "190" },
      { name: "Volume russo", desc: "Leques densos, volume máximo", time: "3h", price: "240" },
      { name: "Kim Kardashian", desc: "Tufos espaçados, olhar marcante", time: "2h30", price: "210" },
      { name: "Manutenção", desc: "Até 21 dias da última aplicação", time: "1h30", price: "110" },
    ],
  },
  {
    name: "Sobrancelhas & facial",
    items: [
      { name: "Design de sobrancelha", desc: "Mapeado pro seu rosto", time: "40min", price: "70" },
      { name: "Design com henna", desc: "Preenche e marca o desenho", time: "1h", price: "90" },
      { name: "Brow lamination", desc: "Fio alinhado e volumoso", time: "1h15", price: "160" },
      { name: "Limpeza de pele", desc: "Com extração de cravos", time: "1h30", price: "180" },
      { name: "Hydra gloss", desc: "Hidratação labial com brilho", time: "40min", price: "100" },
    ],
  },
];

export default function Prices() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-16 md:py-24">

      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">Valores</span>
      <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Quanto custa cada serviço</h1>
      <p className="mt-4 max-w-xl text-[#6A574E]">A avaliação antes da aplicação é gratuita. Se você não souber qual escolher, me chama que a gente decide junto.</p>

      {categories.map((category) => (
        <div key={category.name} className="mt-14">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B06A47]">{category.name}</h2>

          <ul className="mt-4 divide-y divide-[#EFD9CE] border-y border-[#EFD9CE]">
            {category.items.map((item) => (
              <li key={item.name} className="flex items-baseline justify-between gap-6 py-4">
                <div>
                  <h3 className="text-base font-medium text-[#241A16]">{item.name}</h3>
                  <p className="mt-0.5 text-sm text-[#82706A]">{item.desc}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-serif text-lg tabular-nums text-[#B06A47]">R$ {item.price}</p>
                  <p className="text-xs uppercase tracking-wider text-[#B7A79F]">{item.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="mt-14 rounded-3xl bg-[#FBF1EC] p-8 ring-1 ring-[#EFD9CE]">
        <h2 className="font-serif text-xl text-[#241A16]">Bom saber</h2>
        <ul className="mt-4 space-y-2 text-sm text-[#6A574E]">
          <li>A manutenção vale até 21 dias da última aplicação. Depois disso, conta como aplicação nova.</li>
          <li>Pagamento em dinheiro, Pix ou cartão em até 2x.</li>
          <li>Desmarcou com menos de 4h de antecedência? Sem problema na primeira vez, mas me avisa 🙏</li>
        </ul>

        <a href="https://wa.me/5511999999999" className="mt-6 inline-block rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34]">Tirar dúvida no WhatsApp</a>
      </div>

    </section>
  );
}