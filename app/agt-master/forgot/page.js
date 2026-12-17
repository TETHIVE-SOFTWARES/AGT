import Link from "next/link";
import { ForgotForm } from "@/components/admin/DeskPasswordForms";

export const metadata = { title: "Reset desk password — Ambika Global Traders", robots: { index: false } };

export default function ForgotPage() {
  return (
    <main className="mx-auto max-w-[1680px] px-5 pb-16 pt-32 md:px-10 md:pb-24">
      <p className="eyebrow mb-5">Desk</p>
      <h1 className="display text-[10vw] leading-[1.05] text-bone md:text-[4vw]">
        Forgot the
        <span className="block text-steel-400">password?</span>
      </h1>
      <ForgotForm />
      <Link href="/agt-master/login" className="mt-8 inline-block text-[16px] font-medium text-bone-600 underline">
        Back to sign in
      </Link>
    </main>
  );
}
