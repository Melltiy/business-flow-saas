import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Valores | Aura Lash & Beauty Studio",
  description: "Tabela de valores dos serviços de cílios, sobrancelhas e estética facial do Aura Studio.",
};

const categories = [
  {
    name: "Extensão de Cílios",
    items: [
      { name: "Fox", desc: "Efeito delineado e alongado nos cantos externos", time: "1h00", price: "189,99" },
      { name: "Volume Russo", desc: "Leques densos e preenchimento volumoso", time: "1h00", price: "169,99" },
      { name: "Volume Egípcio", desc: "Fios em W, densidade e leveza com acabamento uniforme", time: "1h00", price: "169,99" },
      { name: "Volume Brasileiro", desc: "Fios em Y, efeito marcante e preenchimento de falhas", time: "1h00", price: "159,99" },
      { name: "Volume Light", desc: "Leques suaves para um resultado delicado", time: "1h00", price: "149,99" },
      { name: "Efeito Rímel", desc: "Visual de máscara de cílios caprichada no dia a dia", time: "1h00", price: "149,00" },
    ],
  },
  {
    name: "Sobrancelhas",
    items: [
      { name: "Design com Henna", desc: "Alinhamento, preenchimento e realce do desenho", time: "30 min", price: "49,99" },
      { name: "Design de Sobrancelhas", desc: "Mapeamento e desenho proporcional ao formato do seu rosto", time: "30 min", price: "29,99" },
    ],
  },
  {
    name: "Tratamentos Faciais",
    items: [
      { name: "Limpeza de Pele com Remoção de Cravos", desc: "Extração minuciosa de cravos e impurezas", time: "1h30", price: "Valor a definir" },
      { name: "Apenas Limpeza de Pele", desc: "Higienização facial clássica e revitalização", time: "1h", price: "Valor a definir" },
    ],
  },
];

export default function Prices() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-16 md:py-24">

      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C05C74]">Valores</span>
      <h1 className="mt-3 font-serif text-3xl text-[#241A16] md:text-4xl">Quanto custa cada serviço</h1>
      <p className="mt-4 max-w-xl text-[#73565F]">A avaliação antes da aplicação é gratuita. Se você não souber qual escolher, me chama que a gente decide junto.</p>

      {categories.map((category) => (
        <div key={category.name} className="mt-14">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C05C74]">{category.name}</h2>

          <ul className="mt-4 divide-y divide-[#F1D6DC] border-y border-[#F1D6DC]">
            {category.items.map((item) => (
              <li key={item.name} className="flex items-baseline justify-between gap-6 py-4">
                <div>
                  <h3 className="text-base font-medium text-[#241A16]">{item.name}</h3>
                  <p className="mt-0.5 text-sm text-[#8C6E78]">{item.desc}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-serif text-lg tabular-nums text-[#C05C74]">
                    {item.price.includes("definir") || item.price.includes("consultar") ? item.price : `R$ ${item.price}`}
                  </p>
                  <p className="text-xs uppercase tracking-wider text-[#C4A6AF]">{item.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="mt-14 rounded-3xl bg-[#FAF0F3] p-8 ring-1 ring-[#F1D6DC]">
        <h2 className="font-serif text-xl text-[#241A16]">Bom saber</h2>
        <ul className="mt-4 space-y-2 text-sm text-[#73565F]">
          <li>Cancelamento ou reagendamento de horário deve ser avisado com antecedência mínima de 5 horas.</li>
          <li>Pagamento em dinheiro, PIX ou cartão.</li>
        </ul>

        <a href="https://wa.me/5511999999999" className="mt-6 inline-block rounded-full bg-[#C05C74] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#A8445B]">Tirar mais dúvidas no WhatsApp</a>
      </div>

    </section>
  );
}