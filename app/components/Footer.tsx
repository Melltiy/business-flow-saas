import Link from "next/link";

const link = "transition-colors hover:text-[#B06A47]";

export default function Footer() {
  return (
        <footer className="mt-auto border-t border-[#EFD9CE] bg-[#FBF1EC] px-6 py-7 text-xs text-[#82706A]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center">
        <Link href="/location" className={link}>Localização</Link>
        <a href="https://www.instagram.com/flaviabeautysp/" target="_blank" rel="noopener noreferrer" className={link}>Instagram @flaviabeautysp</a>
        <span>© {new Date().getFullYear()} Studio Flávia Viana · Todos os direitos reservados</span>
      </div>
    </footer>
  );
}