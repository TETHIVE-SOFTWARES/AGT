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
        intro="Keep the step catalogue and contact form in sync — photos and titles for What we stock, plus materials, dropdowns and quantities that My Quote hands to Send enquiry."
        crumb="Products"
        parent={{ href: "/admin", label: "Desk" }}
      />
      <ProductsEnquiryAdmin />
    </main>
  );
}
