import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Valores | Studio Flávia Viana",
  description: "Tabela de valores dos serviços de cílios, sobrancelhas e estética facial do Studio Flávia Viana.",
};

const categories = [
  {
    name: "Extensão de Cílios",
    items: [
      { name: "Fox", desc: "Efeito delineado e alongado nos cantos externos", time: "1h00", price: "189,99" },
      { name: "Kim Kardashian", desc: "Tufos espaçados com efeito desconectado e marcante", time: "1h00", price: "179,99" },
      { name: "Volume Russo", desc: "Leques densos e preenchimento volumoso", time: "1h00", price: "169,99" },
      { name: "Volume Egípcio", desc: "Fios em W, densidade e leveza com acabamento uniforme", time: "1h00", price: "169,99" },
      { name: "Volume Brasileiro", desc: "Fios em Y, efeito marcante e preenchimento de falhas", time: "1h00", price: "159,99" },
      { name: "Volume Light", desc: "Leques suaves para um resultado delicado", time: "1h00", price: "149,99" },
      { name: "Efeito Rímel", desc: "Visual de máscara de cílios caprichada no dia a dia", time: "1h00", price: "149,00" },
      { name: "Cílios Personalizados", desc: "Desenho e mapeamento sob medida para o seu olhar", time: "1h00", price: "A consultar" },
      { name: "Manutenção", desc: "Realizada de 15 a 20 dias após o procedimento", time: "1h00", price: "99,99" },
      { name: "Remoção de Extensão de Cílios", desc: "Remoção segura e cuidadosa sem danificar os fios naturais", time: "Duração variável", price: "20,00" },
    ],
  },
  {
    name: "Sobrancelhas",
    items: [
      { name: "Brow Lamination", desc: "Alinhamento e volume para os fios naturais", time: "1h", price: "99,99" },
      { name: "Design com Henna", desc: "Alinhamento, preenchimento e realce do desenho", time: "30 min", price: "49,99" },
      { name: "Design de Sobrancelhas", desc: "Mapeamento e desenho proporcional ao formato do seu rosto", time: "30 min", price: "29,99" },
    ],
  },
  {
    name: "Tratamentos Faciais",
    items: [
      { name: "Hydra Gloss", desc: "Hidratação labial profunda e regeneração com brilho", time: "1h30 por sessão", price: "150,00" },
      { name: "Limpeza de Pele Completa", desc: "Higienização profunda, esfoliação e nutrição facial", time: "1h30", price: "Valor a definir" },
      { name: "Limpeza de Pele com Dermaplaning", desc: "Limpeza profunda combinada com esfoliação dermaplaning", time: "1h30", price: "Valor a definir" },
      { name: "Limpeza de Pele com Remoção de Cravos", desc: "Extração minuciosa de cravos e impurezas", time: "1h30", price: "Valor a definir" },
      { name: "Apenas Limpeza de Pele", desc: "Higienização facial clássica e revitalização", time: "1h", price: "Valor a definir" },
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
                  <p className="font-serif text-lg tabular-nums text-[#B06A47]">
                    {item.price.includes("definir") || item.price.includes("consultar") ? item.price : `R$ ${item.price}`}
                  </p>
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
          <li>A manutenção de extensão de cílios é realizada de 15 a 20 dias após o procedimento. Após esse período, conta como nova aplicação.</li>
          <li>Cancelamento ou reagendamento de horário deve ser avisado com antecedência mínima de 5 horas.</li>
          <li>Pagamento em dinheiro, PIX ou cartão.</li>
        </ul>

        <a href="https://wa.me/5511999999999" className="mt-6 inline-block rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34]">Tirar mais dúvidas no WhatsApp</a>
      </div>

    </section>
  );
}