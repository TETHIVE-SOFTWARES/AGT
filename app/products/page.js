import { Suspense } from "react";
import ProductsCatalog from "@/components/ProductsCatalog";

export const metadata = {
  title: "Products — Ambika Global Traders, Nagercoil",
  description:
    "Cement, TMT, sand, bricks, paints and more from Ambika Global Traders. Browse the range, then call or mail for a quote.",
};

export default function ProductsPage() {
  return (
    <main>
      <Suspense fallback={<div className="min-h-[50vh] bg-ink-800" />}>
        <ProductsCatalog />
      </Suspense>
    </main>
  );
}
