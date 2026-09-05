"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, MAX_AGE, REMEMBER_AGE, createToken, safeEqual } from "@/lib/auth";

export async function login(_prev: unknown, formData: FormData) {
  const user = String(formData.get("user") ?? "");
  const pass = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";

  await new Promise((r) => setTimeout(r, 500));

  const ok =
    safeEqual(user, process.env.ADMIN_USER ?? "") &&
    safeEqual(pass, process.env.ADMIN_PASSWORD ?? "");

  if (!ok) return { error: "Usuário ou senha incorretos." };

  const maxAge = remember ? REMEMBER_AGE : MAX_AGE;

  (await cookies()).set(COOKIE, createToken(maxAge), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });

  redirect("/admin");
}