import PageHero from "@/components/PageHero";
import AdminNav from "@/components/admin/AdminNav";
import CatalogueItemForm from "@/components/admin/CatalogueItemForm";

export const metadata = {
  title: "Add item — Ambika Global Traders",
  description: "Add an item with its photo and contact enquiry details.",
};

export default function NewProductPage() {
  return (
    <main>
      <PageHero
        image="/img/products-board.webp"
        imageAlt="Corkboard, clipboard and safety vest on a site-office wall"
        fullImage
        aspect="1024/336"
        eyebrow="03 — Products"
        title="Add"
        accent="item."
        intro="One item, one place — the photo feeds What we stock; dropdowns and quantity feed the contact enquiry form."
        crumb="Add"
        parent={{ href: "/admin/products", label: "Products" }}
      />
      <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
        <AdminNav current="/admin/products" />
        <CatalogueItemForm />
      </div>
    </main>
  );
}
