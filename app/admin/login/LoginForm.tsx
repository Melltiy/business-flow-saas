"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { login } from "./actions";

const field = "w-full rounded-xl border border-[#EFD9CE] px-4 py-3 text-sm text-[#241A16] outline-none focus:border-[#B06A47] focus:ring-2 focus:ring-[#B06A47]/25";
const label = "text-xs font-semibold uppercase tracking-[0.15em] text-[#B06A47]";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">

        <div className="flex flex-col items-center text-center">
          <Image src="/logo.png" alt="Studio Flávia Viana" width={83} height={70} priority />
          <h1 className="mt-4 font-serif text-2xl text-[#241A16]">Painel do studio</h1>
          <p className="mt-1 text-sm text-[#82706A]">Entre para gerenciar seus horários.</p>
        </div>

        <form action={action} className="mt-8 flex flex-col gap-4 rounded-3xl bg-white p-7 ring-1 ring-[#EFD9CE]">

          <label className="flex flex-col gap-1.5">
            <span className={label}>Usuário</span>
            <input name="user" type="text" autoComplete="username" required className={field} />
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className={label}>Senha</label>
            <div className="relative">
              <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className={field + " pr-12"} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar senha" : "Mostrar senha"} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#82706A] transition-colors hover:text-[#B06A47]">
                {show ? (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.8 2.8M9.4 5.3A9.3 9.3 0 0112 5c5 0 9 4.5 9 7 0 .9-.7 2.2-1.9 3.5M6.3 6.6C4.1 8 3 9.9 3 12c0 2.5 4 7 9 7 1.5 0 2.9-.4 4.1-1" /></svg>
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M3 12s4-7 9-7 9 7 9 7-4 7-9 7-9-7-9-7z" /><circle cx="12" cy="12" r="2.6" /></svg>
                )}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#6A574E]">
            <input name="remember" type="checkbox" className="h-4 w-4 rounded border-[#EFD9CE] accent-[#B06A47]" />
            Lembrar de mim
          </label>

          {state?.error ? <p className="rounded-xl bg-[#FDECEA] px-4 py-3 text-sm text-[#B03A2E]">{state.error}</p> : null}

          <button type="submit" disabled={pending} className="mt-2 rounded-full bg-[#B06A47] px-6 py-3 text-sm font-medium text-[#FFF6F0] transition-colors hover:bg-[#8A4F34] disabled:bg-[#D6BCAC]">
            {pending ? "Entrando..." : "Entrar"}
          </button>

        </form>
      </div>
    </div>
  );
}