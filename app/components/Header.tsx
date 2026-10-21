"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FEATURES } from "@/lib/features";

const allLinks = [
  { href: "/#tratamentos", label: "Confira nossos Serviços" },
  { href: "/horarios", label: "Horários" },
  { href: "/location", label: "Localização" },
  { href: "/prices", label: "Valores" },
  { href: "/promotions", label: "Promoções", feature: "PROMOTIONS" as const },
  { href: "/courses", label: "Cursos", feature: "COURSES" as const },
  { href: "/aboutUs", label: "Sobre" },
  { href: "/charity", label: "Caridade", feature: "CHARITY" as const },
];

const links = allLinks.filter((item) => !item.feature || FEATURES[item.feature]);

const pillBase = "rounded-full border px-4 py-2 text-sm transition-colors";
const pillOff = "border-[#E3D2C8] bg-white text-[#241A16] hover:border-[#B06A47] hover:text-[#B06A47]";
const pillOn = "border-[#B06A47] bg-[#B06A47] text-[#FFF6F0]";

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E3D2C8] bg-[#FBF7F4]/90 py-4 backdrop-blur">
        <div className="flex items-center justify-between px-4 sm:px-6">

          <Link href="/" className="flex shrink-0 items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-[#B06A47] to-[#D99A7A] text-lg font-serif font-semibold text-white shadow-sm">
              A
            </span>
            <span className="hidden font-serif text-lg leading-tight text-[#241A16] sm:block">
              Aura Studio
              <span className="block font-sans text-[0.62rem] uppercase tracking-[0.25em] text-[#82706A]">Lash &amp; Beauty</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-3 md:flex">
            <a href="/#tratamentos" className="animate-nudge rounded-full bg-[#F3DFD4] px-5 py-2.5 text-sm font-medium text-[#8A4F34] transition-colors hover:bg-[#EBCFC0]">Confira nossos Serviços</a>
            {links.slice(1).map((item) => (
              <Link key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={pillBase + " " + (pathname === item.href ? pillOn : pillOff)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menu" aria-expanded={open} className="grid h-11 w-11 place-items-center rounded-full border border-[#E3D2C8] bg-white text-[#241A16] md:hidden">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>

        </div>
      </header>

      <div onClick={() => setOpen(false)} className={`fixed inset-0 z-50 bg-black/40 transition-opacity duration-300 md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />

      <aside className={`fixed right-0 top-0 z-[60] flex h-full w-72 flex-col bg-[#FBF7F4] shadow-2xl transition-transform duration-300 md:hidden ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex justify-end p-4">
          <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" className="grid h-10 w-10 place-items-center rounded-full text-[#241A16]">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <nav className="flex flex-col gap-1 px-4">
          {links.map((item) => (
            <a key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={pathname === item.href ? "page" : undefined}
              className={"rounded-xl px-4 py-3 text-base transition-colors " + (pathname === item.href ? "bg-[#B06A47] font-medium text-[#FFF6F0]" : "text-[#241A16] hover:bg-[#F3DFD4] hover:text-[#8A4F34]")}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a href="https://wa.me/5511999999999" className="mx-4 mt-auto mb-6 rounded-full bg-[#B06A47] px-6 py-3 text-center text-sm font-medium text-[#FFF6F0]">Agendar pelo WhatsApp</a>
      </aside>
    </>
  );
}