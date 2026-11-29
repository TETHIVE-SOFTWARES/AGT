import EnquiryMaterialsAdmin from "@/components/admin/EnquiryMaterialsAdmin";
import PageHero from "@/components/PageHero";

export const metadata = {
  title: "Enquiry materials — Admin",
  description: "Add and edit the materials shown on the contact enquiry form.",
};

export default function EnquiryMaterialsPage() {
  return (
    <main>
      <PageHero
        image="/img/desk-hero.webp"
        eyebrow="Desk · Enquiry"
        title="Enquiry"
        accent="materials."
        intro="Control the chips, dropdowns and quantity fields on the contact page."
        crumb="Enquiry"
      />
      <EnquiryMaterialsAdmin />
    </main>
  );
}
