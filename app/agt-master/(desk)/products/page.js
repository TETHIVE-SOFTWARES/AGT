import PageHero from "@/components/PageHero";
import ProductsEnquiryAdmin from "@/components/admin/ProductsEnquiryAdmin";

export const metadata = {
  title: "Products & enquiry — Admin",
  description: "Add and edit catalogue products and contact enquiry materials.",
};

export default function AdminProductsPage() {
  return (
    <main>
      <PageHero
        image="/img/products-board.webp"
        imageAlt="Corkboard, clipboard and safety vest on a site-office wall"
        fullImage
        aspect="1024/336"
        eyebrow="03 — Products"
        title="Products &"
        accent="enquiry."
        intro="Add a product with its photo, or edit the materials, dropdowns and quantity fields on the contact enquiry form."
        crumb="Products"
        parent={{ href: "/agt-master", label: "Desk" }}
      />
      <ProductsEnquiryAdmin />
    </main>
  );
}
