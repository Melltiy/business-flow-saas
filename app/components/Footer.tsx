const title = "mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#241A16]";
const link = "transition-colors hover:text-[#B06A47]";

export default function Footer() {
  return (
      <footer className="mt-auto border-t border-[#EFD9CE] bg-[#FBF1EC] px-6 py-10 text-sm text-[#82706A]">
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-3">

        <div>
          <h3 className={title}>Horários</h3>
          <ul className="space-y-1">
            <li>Terça a sexta — 9h às 19h</li>
            <li>Sábado — 9h às 15h</li>
            <li>Domingo e segunda — fechado</li>
          </ul>
        </div>

        <div>
          <h3 className={title}>Onde fica</h3>
          <ul className="space-y-1">
            <li>Rua Exemplo, 000 — Sala 00</li>
            <li>Bairro, Cidade — UF</li>
          </ul>
        </div>

        <div>
          <h3 className={title}>Encontre</h3>
          <ul className="space-y-1">
            <li><a href="https://instagram.com/studioflaviaviana" className={link}>Instagram</a></li>
            <li><a href="https://wa.me/5511999999999" className={link}>WhatsApp</a></li>
          </ul>
        </div>

      </div>

      <p className="mx-auto mt-8 max-w-6xl border-t border-[#E3D2C8] pt-4 text-xs">
        © {new Date().getFullYear()} Studio Flávia Viana
      </p>
    </footer>
  );
}