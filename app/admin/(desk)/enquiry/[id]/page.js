import EnquiryMaterialForm from "@/components/admin/EnquiryMaterialForm";
import FormShell from "@/components/admin/FormShell";
import AdminNav from "@/components/admin/AdminNav";
import PageHero from "@/components/PageHero";

export const metadata = {
  title: "Edit enquiry material — Admin",
  description: "Edit a material chip and its dropdowns on the contact enquiry form.",
};

export default function EditEnquiryMaterialPage({ params }) {
  const materialId = decodeURIComponent(params.id || "");

  return (
    <main>
      <PageHero
        image="/img/desk-hero.webp"
        eyebrow="Desk · Enquiry"
        title="Edit"
        accent="material."
        intro="Changes saved here update the contact enquiry form in this browser."
        crumb="Edit"
        parent={{ href: "/admin/enquiry", label: "Enquiry" }}
      />
      <section className="mx-auto max-w-[1680px] px-5 pb-16 pt-8 md:px-10 md:pb-24">
        <AdminNav current="/admin/enquiry" />
        <FormShell>
          <EnquiryMaterialForm materialId={materialId} />
        </FormShell>
      </section>
    </main>
  );
}
