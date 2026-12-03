import PageHero from "@/components/PageHero";
import ProductsCatalog from "@/components/ProductsCatalog";

export const metadata = {
  title: "Products — Ambika Global Traders, Nagercoil",
  description:
    "Cement, TMT, sand, bricks, paints and more from Ambika Global Traders. Browse the range, then call or mail for a quote.",
};

export default function ProductsPage() {
  return (
    <main>
      <PageHero
        image="/img/openings-hero.webp"
        eyebrow="03 — Catalogue"
        title="Products"
        accent="we stock."
        intro="Same stock as the yard floor — browse the range and send an enquiry when you are ready to load."
        crumb="Products"
      />
      <ProductsCatalog />
    </main>
  );
}
