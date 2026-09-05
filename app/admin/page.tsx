import { requireLogin } from "@/lib/auth";

export default async function AdminHome() {
  await requireLogin();

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-16">
      <h1 className="font-serif text-3xl text-[#241A16]">Painel</h1>
      <p className="mt-3 text-[#6A574E]">Se você está vendo isso, o login funcionou. 🎉</p>
    </div>
  );
}