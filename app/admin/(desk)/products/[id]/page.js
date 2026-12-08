import PageHero from "@/components/PageHero";
import AdminNav from "@/components/admin/AdminNav";
import CatalogueItemForm from "@/components/admin/CatalogueItemForm";

export const metadata = {
  title: "Edit item — Ambika Global Traders",
  description: "Edit an item's photo and contact enquiry details.",
};

export default function EditProductPage({ params }) {
  const itemId = decodeURIComponent(params.id || "");

  return (
    <main>
      <PageHero
        image="/img/products-board.webp"
        imageAlt="Corkboard, clipboard and safety vest on a site-office wall"
        fullImage
        aspect="1024/336"
        eyebrow="03 — Products"
        title="Edit"
        accent="item."
        intro="Changes saved here update What we stock and the contact enquiry form in this browser."
        crumb="Edit"
        parent={{ href: "/admin/products", label: "Products" }}
      />
      <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
        <AdminNav current="/admin/products" />
        <CatalogueItemForm itemId={itemId} />
      </div>
    </main>
  );
}
