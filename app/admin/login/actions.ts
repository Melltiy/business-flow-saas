"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, MAX_AGE, REMEMBER_AGE, createToken, safeEqual } from "@/lib/auth";

export async function login(_prev: unknown, formData: FormData) {
  const user = String(formData.get("user") ?? "").trim();
  const pass = String(formData.get("password") ?? "").trim();
  const remember = formData.get("remember") === "on";

  await new Promise((r) => setTimeout(r, 500));

  const expectedUser = (process.env.ADMIN_USER ?? "").trim();
  const expectedPass = (process.env.ADMIN_PASSWORD ?? "").trim();

  const userOk =
    Boolean(expectedUser) &&
    safeEqual(user.toLowerCase(), expectedUser.toLowerCase());

  const passOk =
    Boolean(expectedPass) &&
    safeEqual(pass, expectedPass);

  if (!userOk || !passOk) return { error: "Usuário ou senha incorretos." };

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