import Link from "next/link";
import PageHero from "@/components/PageHero";

export const metadata = {
  title: "Admin — Ambika Global Traders",
  description: "Yard desk for events and careers. Not linked from the public site.",
};

export default function AdminHome() {
  return (
    <main>
      <PageHero
        image="/img/desk-office.webp"
        imageAlt="Office desk overlooking the materials yard through a window"
        fullImage
        aspect="2024/778"
        eyebrow="Desk"
        title="The yard"
        accent="desk."
        intro="Events, posters, products and enquiry details edited here are saved to the database and show on the public pages for everyone."
        crumb="Desk"
      />
      <section className="mx-auto max-w-[1680px] px-5 pb-16 pt-16 md:px-10 md:pb-24 md:pt-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/agt-master/events" className="group relative border border-bone/10 bg-ink-800 p-8">
            <p className="eyebrow mb-4">01</p>
            <h2 className="display text-3xl text-bone">Events</h2>
            <p className="mt-3 text-sm leading-relaxed text-bone-600">
              Add a meet with its photos and description, or edit one already on the record.
            </p>
            <span className="absolute inset-x-0 bottom-0 block h-px w-0 bg-steel transition-all duration-700 group-hover:w-full" />
          </Link>
          <Link href="/agt-master/careers" className="group relative border border-bone/10 bg-ink-800 p-8">
            <p className="eyebrow mb-4">02</p>
            <h2 className="display text-3xl text-bone">Careers</h2>
            <p className="mt-3 text-sm leading-relaxed text-bone-600">
              Upload a poster, replace it, or take it off the careers page.
            </p>
            <span className="absolute inset-x-0 bottom-0 block h-px w-0 bg-steel transition-all duration-700 group-hover:w-full" />
          </Link>
          <Link href="/agt-master/products" className="group relative border border-bone/10 bg-ink-800 p-8">
            <p className="eyebrow mb-4">03</p>
            <h2 className="display text-3xl text-bone">Products & Enquiry</h2>
            <p className="mt-3 text-sm leading-relaxed text-bone-600">
              Manage catalogue products together with contact materials, dropdowns and quantity fields.
            </p>
            <span className="absolute inset-x-0 bottom-0 block h-px w-0 bg-steel transition-all duration-700 group-hover:w-full" />
          </Link>
          <Link href="/agt-master/home-products" className="group relative border border-bone/10 bg-ink-800 p-8">
            <p className="eyebrow mb-4">04</p>
            <h2 className="display text-3xl text-bone">Home Products</h2>
            <p className="mt-3 text-sm leading-relaxed text-bone-600">
              The photo cards in the scrolling strip on the home page: add, edit, delete and reorder.
            </p>
            <span className="absolute inset-x-0 bottom-0 block h-px w-0 bg-steel transition-all duration-700 group-hover:w-full" />
          </Link>
        </div>
      </section>
    </main>
  );
}
