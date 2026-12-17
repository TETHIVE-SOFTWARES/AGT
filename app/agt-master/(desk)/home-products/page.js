import PageHero from "@/components/PageHero";
import HomeProductsAdmin from "@/components/admin/HomeProductsAdmin";

export const metadata = {
  title: "Home products — Admin",
  description: "Add, edit, delete and reorder the product photos on the home page.",
};

export default function AdminHomeProductsPage() {
  return (
    <main>
      <PageHero
        image="/img/products-board.webp"
        imageAlt="Corkboard, clipboard and safety vest on a site-office wall"
        fullImage
        aspect="1024/336"
        eyebrow="04 — Home page"
        title="Home"
        accent="products."
        intro="The photo cards in the scrolling strip on the home page. Add one, swap a photo, rename, remove or change the order."
        crumb="Home products"
        parent={{ href: "/agt-master", label: "Desk" }}
      />
      <HomeProductsAdmin />
    </main>
  );
}
