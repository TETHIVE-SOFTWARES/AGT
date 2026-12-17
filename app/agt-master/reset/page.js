import Link from "next/link";
import { ResetForm } from "@/components/admin/DeskPasswordForms";
import { resetTokenValid } from "@/lib/server/desk-password";

export const metadata = { title: "New desk password — Ambika Global Traders", robots: { index: false } };

export default async function ResetPage({ searchParams }) {
  const token = String(searchParams?.token || "");
  const valid = await resetTokenValid(token).catch(() => false);

  return (
    <main className="mx-auto max-w-[1680px] px-5 pb-16 pt-32 md:px-10 md:pb-24">
      <p className="eyebrow mb-5">Desk</p>
      <h1 className="display text-[10vw] leading-[1.05] text-bone md:text-[4vw]">
        Choose a
        <span className="block text-steel-400">new password.</span>
      </h1>
      {valid ? (
        <ResetForm token={token} />
      ) : (
        <p className="mt-10 max-w-md text-[18px] leading-relaxed text-bone-600">
          This reset link has expired or was already used.{" "}
          <Link href="/agt-master/forgot" className="font-medium text-bone underline">
            Ask for a new one
          </Link>
          .
        </p>
      )}
    </main>
  );
}
