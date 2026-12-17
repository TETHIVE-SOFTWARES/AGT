import { redirect } from "next/navigation";
import AdminLogin from "@/components/admin/AdminLogin";
import { deskAuthed } from "@/lib/admin-session";

export const metadata = {
  title: "Desk login — Ambika Global Traders",
  description: "Sign in to the yard desk.",
};

export default async function AdminLoginPage({ searchParams }) {
  if (await deskAuthed()) redirect("/agt-master");

  return (
    <main className="mx-auto max-w-[1680px] px-5 pb-16 pt-32 md:px-10 md:pb-24">
      <p className="eyebrow mb-5">Desk</p>
      <h1 className="display text-[10vw] leading-[1.05] text-bone md:text-[4vw]">
        The yard
        <span className="block text-steel-400">desk.</span>
      </h1>
      <p className="mt-6 max-w-[46ch] text-[18px] leading-relaxed text-bone-600">
        Events and posters edited here show on the public pages.
      </p>
      {searchParams?.reset ? (
        <p className="mt-6 text-[16px] font-medium text-bone">Password changed. Sign in with the new one.</p>
      ) : null}
      <AdminLogin />
    </main>
  );
}
