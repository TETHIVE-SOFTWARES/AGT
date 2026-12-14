"use client";

import { useEffect, useRef, useState } from "react";
import Media from "@/components/Media";
import { initGsap, splitChars } from "@/lib/anim";
import { openWhatsApp, submitEnquiry } from "@/lib/api";
import { company, products } from "@/lib/data";

const SERVICES = [
  "Cement",
  "TMT bars & rings",
  "M-sand / P-sand",
  "Bricks & blocks",
  "Paints & waterproofing",
  "Doors, windows & hardware",
  "Full bill of materials",
];

export default function Contact({ lead = true, withMap = false }) {
  const root = useRef(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    service: SERVICES[0],
    message: "",
  });

  useEffect(() => {
    const { gsap } = initGsap();
    const ctx = gsap.context(() => {
      /* Headline detonates character by character */
      const head = root.current.querySelectorAll("[data-chars]");
      head.forEach((h) => {
        const chars = splitChars(h);
        gsap.fromTo(
          chars,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            ease: "power4.out",
            stagger: 0.025,
            scrollTrigger: { trigger: h, start: "top 85%" },
          }
        );
      });

      gsap.fromTo(
        ".ct-field",
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.06,
          scrollTrigger: { trigger: ".ct-form", start: "top 82%" },
        }
      );

      gsap.fromTo(
        ".ct-media",
        { scale: 1.25 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  /* Opens WhatsApp with the message already written, and saves + emails the enquiry. */
  const submit = (e) => {
    e.preventDefault();
    if (!/^(?:\+?91[\s-]?)?[6-9]\d{9}$/.test(form.phone.replace(/[\s()-]/g, ""))) {
      e.currentTarget.elements[1]?.setCustomValidity("Enter a 10-digit mobile number.");
      e.currentTarget.reportValidity();
      return;
    }
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      service: form.service,
      message: form.message.trim(),
    };
    openWhatsApp(payload);
    submitEnquiry({ ...payload, channel: "whatsapp" });
  };

  const field =
    "ct-field w-full border-b border-bone/30 bg-transparent px-0 py-4 text-[18px] font-medium text-bone placeholder:text-bone-500 outline-none transition-colors focus:border-steel";

  /* Homepage keeps the cinematic treatment. The contact page uses the same
     tokens, but on solid cards so the type clears WCAG AA in both palettes. */
  const kicker = lead
    ? "eyebrow"
    : "font-mono text-[10.5px] font-medium uppercase tracking-[0.24em] text-bone-600";

  return (
    <section id="contact" ref={root} className={`${lead ? "on-dark " : ""}relative overflow-hidden bg-ink`}>
      {/* Backdrop */}
      <div className="absolute inset-0">
        {lead ? (
          <>
            <Media
              src="/img/cta.webp"
              alt=""
              sizes="100vw"
              scrim={false}
              className="ct-media absolute inset-0"
            />
            <div className="rays" />
            <div className="flare flare-core" style={{ top: "8%", right: "12%" }} />
            <div className="flare flare-streak" style={{ top: "18%", right: "-8%" }} />
          </>
        ) : (
          <>
            <Media
              src="/img/texture-concrete.webp"
              alt=""
              sizes="100vw"
              scrim={false}
              className="absolute inset-0"
            />
          </>
        )}
      </div>

      <div className="relative mx-auto max-w-[1680px] px-5 py-24 md:px-10 md:py-36">
        {/* ---------- Headline ---------- */}
        {lead ? (
          <div className="mb-16 md:mb-24">
            <p className="eyebrow mb-6">Interested in our services?</p>
            <h2 className="display text-bone">
              <span
                data-chars
                className="block overflow-hidden text-[12.4vw] leading-[1.05] md:text-[6.4vw]"
              >
                READY TO
              </span>
              <span
                data-chars
                className="block overflow-hidden text-[12.4vw] leading-[1.05] text-steel-400 md:text-[6.4vw]"
              >
                BUILD?
              </span>
            </h2>
          </div>
        ) : null}

        <div className="grid gap-14 lg:grid-cols-12 lg:gap-20">
          {/* ---------- Form ---------- */}
          <form
            onSubmit={submit}
            className={
              lead
                ? "ct-form lg:col-span-7"
                : "ct-form rounded-2xl border border-bone/10 bg-ink-800/80 p-6 backdrop-blur md:p-10 lg:col-span-7"
            }
          >
            <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
              <input
                className={field}
                placeholder="Your name"
                aria-label="Your name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <input
                className={field}
                placeholder="Phone number"
                aria-label="Phone number"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => {
                  e.target.setCustomValidity("");
                  setForm({ ...form, phone: e.target.value });
                }}
                required
              />
              <input
                className={`${field} sm:col-span-2`}
                placeholder="Email (optional)"
                aria-label="Email address, optional"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />

              <div className="ct-field sm:col-span-2">
                <p className={`${kicker} mb-4 mt-6`}>What do you need?</p>
                <div className="flex flex-wrap gap-2">
                  {SERVICES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setForm({ ...form, service: s })}
                      className={`rounded-full border px-4 py-2.5 font-mono text-[14px] font-semibold uppercase tracking-[0.08em] transition-all duration-300 ${
                        form.service === s
                          ? "border-steel bg-steel text-white"
                          : "border-bone/20 text-bone-600 hover:border-bone/50 hover:text-bone"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                className={`${field} resize-none sm:col-span-2`}
                rows={3}
                aria-label="Quantity, site location and when you need it"
                placeholder="Quantity, site location, when you need it"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>

            <div className="ct-field mt-10 flex flex-wrap items-center gap-4">
              <button type="submit" className="btn btn-solid">
                Send on WhatsApp
              </button>
              <a href={`tel:${company.phones[0].replace(/\s/g, "")}`} className="btn btn-ghost">
                Or call {company.phones[0]}
              </a>
            </div>

            <p className={`ct-field mt-5 font-mono text-[14px] leading-relaxed tracking-[0.1em] ${lead ? "text-bone-500" : "text-bone-600"}`}>
              OPENS WHATSAPP WITH YOUR MESSAGE ALREADY WRITTEN — JUST PRESS SEND. ENQUIRIES ARE
              ALSO SAVED TO THE YARD DATABASE.
            </p>
          </form>

          {/* ---------- Details ---------- */}
          <div
            className={
              lead
                ? "lg:col-span-5"
                : "rounded-2xl border border-bone/10 bg-ink-800/80 p-6 backdrop-blur md:p-10 lg:col-span-5"
            }
          >
            <div className="space-y-px border-t border-bone/10">
              <div className="border-b border-bone/10 py-6">
                <p className={`${kicker} mb-3`}>Yard address</p>
                <p className="text-[18px] leading-relaxed text-bone">
                  {company.address.line1}
                  <br />
                  {company.address.line2}
                </p>
              </div>

              <div className="border-b border-bone/10 py-6">
                <p className={`${kicker} mb-3`}>Call the counter</p>
                {company.phones.map((p) => (
                  <a
                    key={p}
                    href={`tel:${p.replace(/\s/g, "")}`}
                    className="link-sweep mr-5 inline-block text-[18px] text-bone"
                  >
                    {p}
                  </a>
                ))}
              </div>

              <div className="border-b border-bone/10 py-6">
                <p className={`${kicker} mb-3`}>Email</p>
                <a href={`mailto:${company.email}`} className="link-sweep text-[18px] text-bone">
                  {company.email}
                </a>
              </div>

              <div className="border-b border-bone/10 py-6">
                <p className={`${kicker} mb-3`}>Open</p>
                <p className="text-[18px] text-bone">{company.hours}</p>
              </div>

              {!lead ? (
                <div className="border-b border-bone/10 py-6">
                  <p className={`${kicker} mb-4`}>Social</p>
                  <div className="flex flex-wrap gap-3">
                    {[
                      ["Facebook", company.social.facebook],
                      ["Instagram", company.social.instagram],
                      ["WhatsApp", company.social.whatsapp],
                      ["YouTube", company.social.youtube],
                    ].map(([label, href]) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-bone/15 px-4 py-2.5 font-mono text-[14px] font-semibold uppercase tracking-[0.08em] text-bone-600 transition-all duration-400 hover:border-steel hover:text-bone"
                      >
                        {label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="py-6">
                <p className={`${kicker} mb-4`}>Also stocking</p>
                <p className={`text-[16px] leading-relaxed ${lead ? "text-bone-500" : "text-bone-600"}`}>
                  {products.map((p) => p.title).join(" · ")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {withMap ? (
          <div className="mt-12 md:mt-16">
            <p className={`${kicker} mb-5`}>The yard on the map</p>
            <div className="overflow-hidden rounded-2xl border border-bone/10">
              <iframe
                title="Ambika Global Traders, Erachakulam, Kanyakumari"
                src={company.mapsEmbed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-[260px] w-full md:h-[420px]"
              />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
