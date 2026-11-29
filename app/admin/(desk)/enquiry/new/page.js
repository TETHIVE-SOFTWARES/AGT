import EnquiryMaterialForm from "@/components/admin/EnquiryMaterialForm";
import FormShell from "@/components/admin/FormShell";
import AdminNav from "@/components/admin/AdminNav";
import PageHero from "@/components/PageHero";

export const metadata = {
  title: "Add enquiry material — Admin",
  description: "Add a material chip and optional dropdowns to the contact enquiry form.",
};

export default function NewEnquiryMaterialPage() {
  return (
    <main>
      <PageHero
        image="/img/desk-hero.webp"
        eyebrow="Desk · Enquiry"
        title="Add"
        accent="material."
        intro="A material saved here shows as a chip on the contact enquiry form in this browser."
        crumb="New"
        parent={{ href: "/admin/enquiry", label: "Enquiry" }}
      />
      <section className="mx-auto max-w-[1680px] px-5 pb-16 pt-8 md:px-10 md:pb-24">
        <AdminNav current="/admin/enquiry" />
        <FormShell>
          <EnquiryMaterialForm />
        </FormShell>
      </section>
    </main>
  );
}
