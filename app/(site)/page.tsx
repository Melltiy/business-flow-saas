import Image from "next/image";
import Link from "next/link";
import Services from "../components/Services";
import BeforeAfter from "../components/BeforeAfter";
import Suggestion from "../components/Suggestion";

export default function Home() {
  return (
    <>
      <section className="flex flex-col md:flex-row">

        <div className="relative min-h-[60vw] md:min-h-[70vh] md:w-1/2">
          <Image src="/capa-hq.webp" alt="Cílios e sobrancelhas feitos no Studio Flávia Viana" fill priority unoptimized sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-center" />
        </div>

        <div
          className="flex flex-col justify-center gap-6 px-6 py-16 text-[#FFF6F0] md:w-1/2 md:px-12"
          style={{
            backgroundImage:
              "radial-gradient(90% 70% at 100% 0%, rgba(233,197,152,0.6) 0%, rgba(233,197,152,0) 58%), linear-gradient(145deg, #BE7B5E 0%, #A05F3F 45%, #6E3E28 100%)",
          }}
        >
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFF6F0]/80">Estética facial</span>

          <h1 className="font-serif text-3xl font-light leading-tight md:text-5xl">A sua melhor versão começa no reflexo do espelho.</h1>

          <p className="max-w-md text-lg font-light text-[#FFF6F0]/90">Cílios, sobrancelhas e pele — com hora marcada e atendimento individual em São Paulo.</p>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/horarios" className="w-fit rounded-full bg-[#FFF6F0] px-6 py-3 font-semibold text-[#8A4F34] shadow-md transition-transform hover:-translate-y-0.5 hover:bg-white">
              📅 Ver Horários Livres
            </Link>
            <a href="https://wa.me/5511999999999" className="w-fit rounded-full border border-[#FFF6F0]/60 bg-[#FFF6F0]/15 px-6 py-3 font-semibold text-[#FFF6F0] backdrop-blur transition-all hover:bg-[#FFF6F0]/25 hover:-translate-y-0.5">
              Agendar no WhatsApp
            </a>
          </div>
        </div>

      </section>

      <Services />
      <BeforeAfter />
      <Suggestion />
    </>
  );
}