"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import PageHero from "@/components/PageHero";
import {
  cementBrands,
  cementRates,
  formatInr,
  productRates,
  tileFlexVariants,
  tmtBarOptions,
  tmtRates,
  tmtRingOptions,
  tmtRingSamplePrice,
  tmtUnit,
} from "@/data/catalog";

const QUOTE_KEY = "agt.quote.v1";

/** Client flow: Category → Brand → Product → Detail */
const CATEGORIES = [
  {
    id: "steel",
    label: "Steel & TMT",
    desc: "TMT rods, steel bars and accessories",
    img: "/img/p-tmt.jpg",
    heroImg: "/img/p-tmt.jpg",
  },
  {
    id: "cement",
    label: "Cement",
    desc: "OPC, PPC and specialty bags from trusted mills",
    img: "/img/p-cement.png",
    heroImg: "/img/p-cement.png",
  },
  {
    id: "sand",
    label: "Sand",
    desc: "M-sand, P-sand and aggregates for site mix",
    img: "/img/p-msand.png",
    heroImg: "/img/p-msand.png",
    skipBrands: true,
  },
  {
    id: "masonry",
    label: "Bricks & blocks",
    desc: "Clay bricks, fly-ash and solid / hollow blocks",
    img: "/img/p-bricks.jpg",
    heroImg: "/img/p-bricks.jpg",
    skipBrands: true,
  },
  {
    id: "paints",
    label: "Paints",
    desc: "Interior, exterior and waterproof coatings",
    img: "/img/p-paints.png",
    heroImg: "/img/p-paints.png",
  },
  {
    id: "waterproof",
    label: "Waterproofing",
    desc: "Compounds, coatings and sealants for dry sites",
    img: "/img/p-waterproof.png",
    heroImg: "/img/p-waterproof.png",
    skipBrands: true,
  },
  {
    id: "tile",
    label: "Tile adhesives & grout",
    desc: "Tile Fixo, Tile Flex, tile grout and epoxy grout",
    img: "/img/p-tile-adhesives.png",
    heroImg: "/img/p-tile-adhesives.png",
    skipBrands: true,
  },
  {
    id: "joinery",
    label: "Doors & hardware",
    desc: "Doors, windows, gates, handles and fittings",
    img: "/img/p-doors.jpg",
    heroImg: "/img/p-doors.jpg",
    skipBrands: true,
  },
];

const STEEL_BRANDS = [
  {
    id: "tirumala",
    label: "Tirumala",
    sub: "TMT Bars & Steel Products",
    logo: "/brands/tirumala.png",
    barKey: "TIRUMALA TMT",
    ringKey: null,
  },
  {
    id: "tata",
    label: "TATA Tiscon",
    sub: "TMT Bars & Steel Products",
    logo: "/brands/tata-tiscon.png",
    barKey: "TATA TMT",
    ringKey: "TATA",
  },
  {
    id: "agni",
    label: "AGNI Steels",
    sub: "TMT Bars & Steel Products",
    logo: "/brands/agni.png",
    barKey: "AGNI TMT",
    ringKey: "AGNI",
  },
];

const CEMENT_FAMILIES = [
  {
    id: "ultratech",
    label: "UltraTech",
    logo: "/brands/ultratech.png",
    variants: cementBrands.filter((b) => b.startsWith("Ultratech")),
  },
  {
    id: "dalmia",
    label: "Dalmia",
    logo: "/brands/dalmia.png",
    variants: cementBrands.filter((b) => b.startsWith("Dalmia")),
  },
  {
    id: "ramco",
    label: "Ramco",
    logo: "/brands/ramco-supergrade.png",
    variants: cementBrands.filter((b) => b.startsWith("Ramco")),
  },
];

const PAINT_BRANDS = [
  { id: "berger", label: "Berger", logo: "/brands/berger.png", sub: "Paints & coatings" },
  { id: "asian", label: "Asian Paints", logo: "/brands/asian-paints.png", sub: "Paints & coatings" },
];

/** Categories that skip brand step → product list → detail */
const DIRECT_PRODUCTS = {
  sand: [
    {
      id: "msand",
      label: "M-Sand",
      desc: "Manufactured sand for high-compression concrete.",
      img: "/img/p-msand.png",
      unit: "unit",
    },
    {
      id: "psand",
      label: "P-Sand",
      desc: "Plastering sand, 0–2.36 mm, ready for mortar.",
      img: "/img/p-psand.png",
      unit: "unit",
    },
    {
      id: "jalli",
      label: "Jalli",
      desc: "Crushed aggregate for concrete and RCC work.",
      img: "/img/p-jalli.webp",
      unit: "unit",
    },
  ],
  masonry: [
    {
      id: "bricks",
      label: "Bricks",
      desc: "Clay, fly-ash and wire-cut bricks — sorted lots, uniform burn.",
      img: "/img/p-bricks.jpg",
      unit: "1000",
    },
    {
      id: "blocks",
      label: "Cement Bricks / Solid Blocks",
      desc: "Solid, hollow and cellular blocks for faster masonry.",
      img: "/img/p-blocks.webp",
      unit: "pcs",
    },
  ],
  waterproof: [
    {
      id: "waterproofing",
      label: "Waterproofing",
      desc: "Integral compounds, SBR agents and elastomeric coatings.",
      img: "/img/p-waterproof.png",
      unit: "kg",
    },
    {
      id: "bitu-pro",
      label: "Bitu Pro",
      desc: "Bitumen coating for terraces, roofs, bathrooms and basements.",
      img: "/img/p-bitu.png",
      unit: "litre",
    },
    {
      id: "wp-compound",
      label: "Waterproofing Compound",
      desc: "Mixed with cement for denser plaster and concrete.",
      img: "/img/p-compound.png",
      unit: "kg",
    },
    {
      id: "weather-pro",
      label: "Weather Pro",
      desc: "Integral compound for site-mixed concrete and mortar.",
      img: "/img/p-weather.png",
      unit: "litre",
    },
    {
      id: "seal-dry",
      label: "Seal & Dry",
      desc: "SBR bonding agent and waterproof coating.",
      img: "/img/p-sealdry.png",
      unit: "litre",
    },
    {
      id: "hiflex",
      label: "Seal & Dry Hi-Flex",
      desc: "Two-component elastomeric coating for wet areas.",
      img: "/img/p-hiflex.png",
      unit: "set",
    },
  ],
  tile: [
    {
      id: "tile-fixo",
      label: "Tile Fixo",
      desc: "Polymer-modified adhesive for vitrified tiles.",
      img: "/img/p-tilefixo.png",
      unit: "kg",
    },
    {
      id: "tile-flex",
      label: "Tile Flex",
      desc: "Tile Flex VT / NT adhesives in grey and white.",
      img: "/img/p-tile-flex.png",
      unit: "kg",
      variants: [...tileFlexVariants],
      enquiryField: "variant",
    },
    {
      id: "tile-grout",
      label: "Tile Grout",
      desc: "1 kg packs in white, brown, ivory, grey, blue and terracotta.",
      img: "/img/p-tilegrout.jpg",
      unit: "kg",
    },
    {
      id: "epoxy-grout",
      label: "Epoxy Grout",
      desc: "1 kg packs in white, blue, brown, grey and gold.",
      img: "/img/p-epoxygrout.jpg",
      unit: "kg",
    },
  ],
  joinery: [
    {
      id: "doors",
      label: "Doors",
      desc: "Wooden doors in over 650 designs, custom orders accepted.",
      img: "/img/p-doors.jpg",
      unit: "pcs",
    },
    {
      id: "windows",
      label: "Windows",
      desc: "Teak, oak and designer wooden windows.",
      img: "/img/p-window.jpg",
      unit: "pcs",
    },
    {
      id: "gates",
      label: "Gates",
      desc: "Front entry gates in a range of designs.",
      img: "/img/p-gate.jpg",
      unit: "pcs",
    },
    {
      id: "hardware",
      label: "Hardware",
      desc: "Handles, hinges, latches and metal fixtures.",
      img: "/img/p-hardware.jpg",
      unit: "units",
    },
  ],
};

function loadQuote() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUOTE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveQuote(items) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(QUOTE_KEY, JSON.stringify(items));
  window.sessionStorage.setItem(QUOTE_KEY, JSON.stringify(items));
}

function ArrowBtn({ className = "" }) {
  return (
    <span
      className={`inline-flex h-10 w-10 shrink-0 grow-0 basis-10 items-center justify-center self-center rounded-full bg-steel text-white ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function ChoiceCard({ img, logo, title, desc, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border-2 border-bone/15 bg-ink text-left transition-all duration-300 hover:border-steel hover:shadow-[0_0_0_1px_rgb(var(--c-steel)),0_0_24px_rgb(var(--c-steel)/0.35)]"
    >
      <div className="relative aspect-[5/3] overflow-hidden bg-ink-700">
        {img ? (
          <Image
            src={img}
            alt=""
            fill
            sizes="(max-width:768px) 100vw, 25vw"
            className="object-contain p-4 transition-transform duration-700 group-hover:scale-105"
          />
        ) : null}
        {logo ? (
          <div className="absolute inset-0 flex items-center justify-center bg-ink p-5 md:p-6">
            <Image
              src={logo}
              alt=""
              width={320}
              height={160}
              className="h-auto max-h-[78%] w-auto max-w-[88%] object-contain"
            />
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-3 p-5">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[22px] leading-tight text-bone">{title}</h3>
          {desc ? <p className="mt-2 text-[14px] leading-relaxed text-bone-500">{desc}</p> : null}
        </div>
        <ArrowBtn className="transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

function BreadcrumbBar({ crumbs, onBack }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-bone-500 sm:text-[13px]"
      >
        {crumbs.map((c, i) => (
          <span key={`${c.label}-${i}`} className="flex items-center gap-2">
            {i > 0 ? <span aria-hidden className="text-bone-400">{">"}</span> : null}
            {c.onClick ? (
              <button type="button" onClick={c.onClick} className="hover:text-bone">
                {c.label}
              </button>
            ) : c.href ? (
              <Link href={c.href} className="hover:text-bone">
                {c.label}
              </Link>
            ) : (
              <span className="text-bone">{c.label}</span>
            )}
          </span>
        ))}
      </nav>
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-steel"
        >
          <span aria-hidden>←</span> Back
        </button>
      ) : null}
    </div>
  );
}

function StepChrome({ crumbs, onBack, title, intro, heroImg }) {
  return (
    <div className="pt-28 md:pt-32">
      {heroImg ? (
        <div className="relative mx-auto max-w-[1680px] px-5 md:px-10">
          <div className="relative min-h-[200px] overflow-hidden rounded-2xl md:min-h-[260px]">
            <Image src={heroImg} alt="" fill sizes="100vw" className="object-cover" priority />
            <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
            <div className="relative z-10 flex max-w-[40ch] flex-col justify-end px-6 py-10 md:px-10 md:py-14">
              <h1 className="display text-[clamp(2rem,5vw,3.2rem)] leading-[1.05] text-bone">{title}</h1>
              {intro ? <p className="mt-3 text-[16px] leading-relaxed text-bone-600">{intro}</p> : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-[1680px] px-5 md:px-10">
          <h1 className="display text-[clamp(2rem,5vw,3.2rem)] leading-[1.05] text-bone">{title}</h1>
          {intro ? <p className="mt-3 max-w-[52ch] text-[16px] leading-relaxed text-bone-600">{intro}</p> : null}
        </div>
      )}

      {/* Breadcrumb sits under the banner, above the cards */}
      <div className="mx-auto max-w-[1680px] border-b border-bone/10 px-5 py-5 md:px-10">
        <BreadcrumbBar crumbs={crumbs} onBack={onBack} />
      </div>
    </div>
  );
}

function QuoteDock({ items, open, setOpen, onRemove, onClear }) {
  const count = items.length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-5 z-50 inline-flex items-center gap-2.5 bg-steel px-5 py-3.5 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-white shadow-lg md:bottom-8 md:right-8"
      >
        My Quote ({count})
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60]">
          <button type="button" aria-label="Close quote" className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} />
          <div className="absolute bottom-0 right-0 flex h-[min(85vh,640px)] w-full flex-col border-t border-bone/10 bg-ink-800 md:bottom-8 md:right-8 md:h-auto md:max-h-[80vh] md:w-[420px] md:border">
            <div className="flex items-center justify-between border-b border-bone/10 px-5 py-4">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-[0.16em] text-bone">
                My Quote ({count})
              </p>
              <button type="button" onClick={() => setOpen(false)} className="font-mono text-[13px] uppercase tracking-[0.12em] text-bone-500">
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {count === 0 ? (
                <p className="text-sm text-bone-500">No items yet.</p>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li key={item.id} className="border border-bone/10 bg-ink p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-lg text-bone">{item.title}</p>
                          <p className="mt-1 text-[13px] text-bone-500">
                            {[item.brand, item.size, item.weight].filter(Boolean).join(" · ")}
                          </p>
                          <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-bone-600">
                            Qty {item.qty} {item.unit}
                          </p>
                        </div>
                        <button type="button" onClick={() => onRemove(item.id)} className="font-mono text-[12px] uppercase text-bone-500">
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-3 border-t border-bone/10 p-5">
              {count ? (
                <button
                  type="button"
                  onClick={onClear}
                  className="w-full border border-bone/15 px-4 py-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-bone-600"
                >
                  Clear quote
                </button>
              ) : null}
              <Link
                href="/contact#enquiry"
                onClick={() => {
                  try {
                    window.sessionStorage.setItem("agt.quote.apply", "1");
                    window.sessionStorage.removeItem("agt.quote.enquiry");
                    window.sessionStorage.setItem(QUOTE_KEY, JSON.stringify(items));
                    window.localStorage.setItem(QUOTE_KEY, JSON.stringify(items));
                  } catch {
                    /* ignore */
                  }
                  setOpen(false);
                }}
                className="btn btn-solid !flex w-full !justify-center !px-4 !py-3 text-[13px]"
              >
                Send enquiry
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function SizeChips({ sizes, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map((mm) => {
        const on = value === mm;
        return (
          <button
            key={mm}
            type="button"
            onClick={() => onChange(mm)}
            className={`min-w-[4.5rem] border px-4 py-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.1em] transition-colors ${
              on ? "border-steel bg-steel text-white" : "border-bone/15 bg-ink text-bone-600 hover:border-bone/35"
            }`}
          >
            {mm} mm
          </button>
        );
      })}
    </div>
  );
}

function DetailSteelRods({ brand, onAdd }) {
  const sizes = brand.barKey
    ? Object.keys(tmtBarOptions[brand.barKey] || {})
    : brand.sizes || ["8", "10", "12", "16", "20", "25"];
  const [size, setSize] = useState(sizes.includes("12") ? "12" : sizes[0]);
  const [qty, setQty] = useState("1");
  const row = brand.barKey ? tmtBarOptions[brand.barKey]?.[size] : null;
  const rate = brand.barKey ? tmtRates[brand.barKey]?.[size] : null;
  const price = formatInr(rate?.price);

  return (
    <DetailShell
      title="TMT Steel Rods"
      subtitle={`${brand.label} | Steel & TMT`}
      desc="High-strength, ductile TMT bars for long-lasting and safe construction."
      img="/img/p-tmt.jpg"
    >
      <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Select Size</p>
      <div className="mt-3">
        <SizeChips sizes={sizes} value={size} onChange={setSize} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Weight / Rod</p>
          <p className="mt-2 text-[18px] text-bone">{row?.weight != null ? `${row.weight} kg` : "—"}</p>
        </div>
        <div>
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Rate</p>
          <p className="mt-2 text-[18px] font-semibold text-steel">
            {price || formatInr(productRates["TMT Steel Rods"]?.price) || "—"}
          </p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone-500">{tmtUnit}</p>
        </div>
      </div>

      <div className="mt-6">
        <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">
          Quantity (Rods)
        </p>
        <input
          type="number"
          min="1"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="mt-3 w-28 border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone outline-none focus:border-steel"
        />
      </div>

      <button
        type="button"
        disabled={!qty || Number(qty) < 1}
        onClick={() =>
          onAdd({
            id: `rod-${brand.id}-${size}-${Date.now()}`,
            title: "TMT Steel Rods",
            enquiryTitle: "TMT Bars",
            kind: "tmt-bars",
            brand: brand.label,
            barKey: brand.barKey,
            size: `${size} mm`,
            sizeMm: String(size),
            weight: row?.weight != null ? `${row.weight} kg/rod` : "",
            qty: String(qty),
            unit: "rods",
          })
        }
        className="mt-8 inline-flex w-full items-center justify-center gap-2 bg-steel px-5 py-3.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40 sm:w-auto"
      >
        + Add to Quote
      </button>
    </DetailShell>
  );
}

function DetailSteelRings({ brand, onAdd }) {
  const ringKey = brand.ringKey;
  const barSizes = Object.keys(tmtRingOptions[ringKey] || {});
  const [barMm, setBarMm] = useState(barSizes[0] || "8");
  const sizes = Object.keys(tmtRingOptions[ringKey]?.[barMm] || {});
  const [size, setSize] = useState(sizes[0] || "");
  const [qty, setQty] = useState("1");

  useEffect(() => {
    const next = Object.keys(tmtRingOptions[ringKey]?.[barMm] || {});
    if (!next.includes(size)) setSize(next[0] || "");
  }, [ringKey, barMm, size]);

  const weight = tmtRingOptions[ringKey]?.[barMm]?.[size]?.weight;

  if (!ringKey) {
    return (
      <div className="border border-bone/10 bg-ink p-8 text-sm text-bone-500">
        Ring sizes for {brand.label} will be listed once the yard sheet is added.
      </div>
    );
  }

  return (
    <DetailShell
      title="TMT Rings"
      subtitle={`${brand.label} | Steel & TMT`}
      desc="Pre-bent rings for columns and beams — ready for site."
      img="/img/p-rings.png"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Bar (mm)</span>
          <select
            className="mt-2 w-full border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone"
            value={barMm}
            onChange={(e) => setBarMm(e.target.value)}
          >
            {barSizes.map((mm) => (
              <option key={mm} value={mm}>
                {mm} mm
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Size</span>
          <select
            className="mt-2 w-full border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone"
            value={size}
            onChange={(e) => setSize(e.target.value)}
          >
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-4 text-[16px] text-bone">Weight: {weight != null ? `${weight} kg` : "—"}</p>
      <p className="mt-2 text-[18px] font-semibold text-steel">
        {formatInr(productRates["TMT Rings"]?.price ?? tmtRingSamplePrice)}
      </p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone-500">per piece</p>
      <div className="mt-6">
        <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Quantity</span>
        <input
          type="number"
          min="1"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="mt-2 w-28 border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone"
        />
      </div>
      <button
        type="button"
        disabled={!qty || Number(qty) < 1}
        onClick={() =>
          onAdd({
            id: `ring-${brand.id}-${barMm}-${size}-${Date.now()}`,
            title: "TMT Rings",
            enquiryTitle: "TMT Rings",
            kind: "tmt-rings",
            brand: brand.label,
            ringKey: brand.ringKey,
            size: `${barMm} mm · ${size}`,
            barMm: String(barMm),
            ringSize: String(size),
            weight: weight != null ? `${weight} kg` : "",
            qty: String(qty),
            unit: "pcs",
          })
        }
        className="mt-8 inline-flex w-full items-center justify-center gap-2 bg-steel px-5 py-3.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40 sm:w-auto"
      >
        + Add to Quote
      </button>
    </DetailShell>
  );
}

function DetailCement({ family, onAdd }) {
  const variants = family.variants?.length ? family.variants : [family.label];
  const [variant, setVariant] = useState(variants[0]);
  const [qty, setQty] = useState("1");
  const rate = cementRates[variant] || { price: null, unit: "per bag" };
  const price = formatInr(rate.price);

  return (
    <DetailShell
      title={family.label}
      subtitle="Cement"
      desc="Bagged cement, ready to load from the Erachakulam yard."
      img="/img/p-cement.png"
    >
      {variants.length > 1 ? (
        <div>
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Variant</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={`border px-4 py-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.08em] ${
                  variant === v ? "border-steel bg-steel text-white" : "border-bone/15 text-bone-600"
                }`}
              >
                {v.replace(/^(Ultratech|Dalmia|Ramco)\s+/i, "")}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="mt-6 text-[18px] font-semibold text-steel">
        {price || formatInr(productRates.Cement?.price) || "—"}
      </p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone-500">per bag</p>
      <div className="mt-6">
        <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Quantity (Bags)</p>
        <input
          type="number"
          min="1"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="mt-2 w-28 border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone"
        />
      </div>
      <button
        type="button"
        disabled={!qty || Number(qty) < 1}
        onClick={() =>
          onAdd({
            id: `cement-${variant}-${Date.now()}`,
            title: "Cement",
            enquiryTitle: "Cement",
            brand: variant,
            fields: { brand: variant },
            size: "",
            weight: "",
            qty: String(qty),
            unit: "bags",
          })
        }
        className="mt-8 inline-flex w-full items-center justify-center gap-2 bg-steel px-5 py-3.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40 sm:w-auto"
      >
        + Add to Quote
      </button>
    </DetailShell>
  );
}

function DetailSimple({ product, brandLabel, categoryLabel, onAdd }) {
  const variants = product.variants || [];
  const [variant, setVariant] = useState(variants[0] || "");
  const [qty, setQty] = useState("1");
  const rate = productRates[product.label] || { price: 999, unit: product.unit || "unit" };
  const price = formatInr(rate.price);
  return (
    <DetailShell
      title={product.label}
      subtitle={[brandLabel, categoryLabel].filter(Boolean).join(" | ")}
      desc={product.desc}
      img={product.img}
    >
      {variants.length ? (
        <div className="mb-6">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">
            Variant
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={`border px-4 py-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.08em] ${
                  variant === v ? "border-steel bg-steel text-white" : "border-bone/15 text-bone-600"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="text-[18px] font-semibold text-steel">{price}</p>
      {rate.unit ? (
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone-500">{rate.unit}</p>
      ) : null}
      <div className="mt-6">
        <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">Quantity</p>
        <input
          type="number"
          min="1"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="mt-2 w-28 border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone"
        />
      </div>
      <button
        type="button"
        disabled={!qty || Number(qty) < 1}
        onClick={() =>
          onAdd({
            id: `${product.id}-${variant || "std"}-${Date.now()}`,
            title: product.label,
            enquiryTitle: product.enquiryTitle || product.label,
            brand: brandLabel || variant || "",
            size: variant && brandLabel ? variant : "",
            fields: variant
              ? product.enquiryField
                ? { [product.enquiryField]: variant }
                : { variant }
              : undefined,
            weight: "",
            qty: String(qty),
            unit: product.unit || "units",
          })
        }
        className="mt-8 inline-flex w-full items-center justify-center gap-2 bg-steel px-5 py-3.5 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40 sm:w-auto"
      >
        + Add to Quote
      </button>
    </DetailShell>
  );
}

function DetailShell({ title, subtitle, desc, img, children }) {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-bone/10 bg-ink-700">
          {img ? (
            <Image
              src={img}
              alt={title}
              fill
              sizes="(max-width:1024px) 100vw, 50vw"
              className="object-contain p-6"
            />
          ) : null}
        </div>
      </div>
      <div>
        <h2 className="font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-tight text-bone">{title}</h2>
        {subtitle ? <p className="mt-2 font-mono text-[13px] uppercase tracking-[0.12em] text-bone-500">{subtitle}</p> : null}
        {desc ? <p className="mt-4 text-[16px] leading-relaxed text-bone-600">{desc}</p> : null}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

function productsHref({ cat, brand, item } = {}) {
  const params = new URLSearchParams();
  if (cat) params.set("cat", cat);
  if (brand) params.set("brand", brand);
  if (item) params.set("item", item);
  const q = params.toString();
  return q ? `/products?${q}` : "/products";
}

export default function ProductsCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [quote, setQuote] = useState([]);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [toast, setToast] = useState("");

  const categoryId = searchParams.get("cat");
  const brandId = searchParams.get("brand");
  const productId = searchParams.get("item");

  const category = useMemo(() => CATEGORIES.find((c) => c.id === categoryId) || null, [categoryId]);
  const steelBrand = useMemo(() => STEEL_BRANDS.find((b) => b.id === brandId) || null, [brandId]);
  const cementFamily = useMemo(() => CEMENT_FAMILIES.find((b) => b.id === brandId) || null, [brandId]);
  const paintBrand = useMemo(() => PAINT_BRANDS.find((b) => b.id === brandId) || null, [brandId]);
  const directList = DIRECT_PRODUCTS[categoryId] || [];
  const directProduct = useMemo(() => {
    const list = DIRECT_PRODUCTS[categoryId] || [];
    return list.find((p) => p.id === productId) || null;
  }, [categoryId, productId]);

  const step = useMemo(() => {
    if (!categoryId || !category) return "categories";
    if (productId) return "detail";
    if (category.skipBrands) return "products";
    if (brandId && (categoryId === "cement" || categoryId === "paints")) return "detail";
    if (brandId) return "products";
    return "brands";
  }, [categoryId, category, brandId, productId]);

  useEffect(() => {
    setQuote(loadQuote());
  }, []);

  useEffect(() => {
    /* Query-param steps keep the same pathname, so SiteShell won't reset scroll.
       Jump to top immediately via Lenis (smooth window.scrollTo looks half-scrolled). */
    const jumpTop = () => {
      const lenis = window.__lenis;
      if (lenis) lenis.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
    };
    jumpTop();
    const t = window.setTimeout(jumpTop, 50);
    return () => window.clearTimeout(t);
  }, [step, categoryId, brandId, productId]);

  const go = useCallback(
    (next) => {
      router.push(productsHref(next), { scroll: false });
    },
    [router]
  );

  const addToQuote = useCallback((item) => {
    setQuote((prev) => {
      const next = [...prev, item];
      saveQuote(next);
      return next;
    });
    setToast("Added to quote");
    window.setTimeout(() => setToast(""), 1800);
  }, []);

  const goCategories = () => go({});

  const pickCategory = (id) => {
    const cat = CATEGORIES.find((c) => c.id === id);
    go({ cat: id });
    if (!cat) return;
  };

  const pickBrand = (id) => {
    if (categoryId === "cement" || categoryId === "paints") {
      go({ cat: categoryId, brand: id, item: categoryId === "cement" ? "cement" : "paint" });
      return;
    }
    go({ cat: categoryId, brand: id });
  };

  const pickProduct = (id) => {
    go({ cat: categoryId, brand: brandId || undefined, item: id });
  };

  const back = () => {
    if (step === "detail") {
      if (categoryId === "cement" || categoryId === "paints") {
        go({ cat: categoryId });
        return;
      }
      if (category?.skipBrands) {
        go({ cat: categoryId });
        return;
      }
      go({ cat: categoryId, brand: brandId || undefined });
      return;
    }
    if (step === "products") {
      if (category?.skipBrands) {
        goCategories();
        return;
      }
      go({ cat: categoryId });
      return;
    }
    if (step === "brands") {
      goCategories();
    }
  };

  /* Path like: Products > Steel & TMT > TATA Tiscon > TMT Steel Rods */
  const crumbs = [];
  if (step === "categories") {
    crumbs.push({ label: "Home", href: "/" });
    crumbs.push({ label: "Products" });
  } else if (category) {
    crumbs.push({ label: "Products", onClick: goCategories });
    crumbs.push({
      label: category.label,
      onClick: () => pickCategory(category.id),
    });
    if (steelBrand && categoryId === "steel") {
      crumbs.push({
        label: steelBrand.label,
        onClick: () => go({ cat: "steel", brand: steelBrand.id }),
      });
    }
    if (cementFamily && categoryId === "cement") crumbs.push({ label: cementFamily.label });
    if (paintBrand && categoryId === "paints") crumbs.push({ label: paintBrand.label });
    if (productId === "rods") crumbs.push({ label: "TMT Steel Rods" });
    if (productId === "rings") crumbs.push({ label: "TMT Rings" });
    if (productId === "wire") crumbs.push({ label: "Binding Wire" });
    if (directProduct) crumbs.push({ label: directProduct.label });
    if (crumbs.length) {
      crumbs[crumbs.length - 1] = { ...crumbs[crumbs.length - 1], onClick: null, href: undefined };
    }
  }

  const leaveProducts = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push("/");
  };

  const steelProducts = [
    {
      id: "rods",
      label: "TMT Steel Rods",
      desc: "High-strength TMT bars for RCC work.",
      img: "/img/p-tmt.jpg",
      available: Boolean(steelBrand?.barKey || steelBrand?.sizes),
    },
    {
      id: "rings",
      label: "TMT Rings",
      desc: "Pre-bent rings for columns and beams.",
      img: "/img/p-rings.png",
      available: Boolean(steelBrand?.ringKey),
    },
    {
      id: "wire",
      label: "Binding Wire",
      desc: "Heat-treated, galvanised and PVC-coated options.",
      img: "/img/p-wire.png",
      available: true,
    },
  ].filter((p) => p.available || p.id === "rods");

  return (
    <section className="bg-ink-800 pb-28">
      {step === "categories" ? (
        <>
          <PageHero
            image="/img/openings-hero.webp"
            eyebrow="03 — Catalogue"
            title="Products"
            accent="we stock."
            intro="Same stock as the yard floor — browse the range and send an enquiry when you are ready to load."
            crumb="Products"
          />
          <div className="mx-auto max-w-[1680px] px-5 pt-8 md:px-10 md:pt-12">
            <div className="border-b border-bone/10 pb-8">
              <p className="eyebrow mb-3">Our range</p>
              <h2 className="display max-w-[18ch] text-[7vw] leading-[1.05] text-bone md:text-[2.4vw]">
                What we stock.
              </h2>
              <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-bone-600">
                Browse the full range — cement, steel, sand, masonry, paints and waterproofing —
                and send an enquiry when you are ready to load.
              </p>
            </div>
            <div className="py-6">
              <BreadcrumbBar crumbs={crumbs} onBack={leaveProducts} />
            </div>
            <div className="grid gap-5 pb-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {CATEGORIES.map((c) => (
                <ChoiceCard
                  key={c.id}
                  img={c.img}
                  title={c.label}
                  desc={c.desc}
                  onClick={() => pickCategory(c.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {step === "brands" && categoryId === "steel" ? (
        <>
          <StepChrome
            crumbs={crumbs}
            onBack={back}
            title="Steel & TMT"
            intro="Choose from trusted TMT steel brands for your construction needs."
            heroImg={category.heroImg}
          />
          <div className="mx-auto max-w-[1680px] px-5 py-12 md:px-10">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {STEEL_BRANDS.map((b) => (
                <ChoiceCard
                  key={b.id}
                  logo={b.logo}
                  title={b.label}
                  desc={b.sub}
                  onClick={() => pickBrand(b.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {step === "brands" && categoryId === "cement" ? (
        <>
          <StepChrome
            crumbs={crumbs}
            onBack={back}
            title="Cement"
            intro="Pick a mill brand, then set bag quantity for your quote."
            heroImg={category.heroImg}
          />
          <div className="mx-auto max-w-[1680px] px-5 py-12 md:px-10">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {CEMENT_FAMILIES.map((b) => (
                <ChoiceCard
                  key={b.id}
                  logo={b.logo}
                  title={b.label}
                  desc="Bagged cement, ready to load."
                  onClick={() => pickBrand(b.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {step === "brands" && categoryId === "paints" ? (
        <>
          <StepChrome
            crumbs={crumbs}
            onBack={back}
            title="Paints"
            intro="Trusted coating brands stocked at the yard."
            heroImg={category.heroImg}
          />
          <div className="mx-auto max-w-[1680px] px-5 py-12 md:px-10">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {PAINT_BRANDS.map((b) => (
                <ChoiceCard
                  key={b.id}
                  logo={b.logo}
                  title={b.label}
                  desc={b.sub}
                  onClick={() => pickBrand(b.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {step === "products" && categoryId === "steel" && steelBrand ? (
        <>
          <StepChrome
            crumbs={crumbs}
            onBack={back}
            title={`${steelBrand.label} Products`}
            intro="High-strength and reliable steel products for safe and durable construction."
            heroImg="/img/p-tmt.jpg"
          />
          <div className="mx-auto max-w-[1680px] px-5 py-12 md:px-10">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {steelProducts.map((p) => (
                <ChoiceCard
                  key={p.id}
                  img={p.img}
                  title={p.label}
                  desc={p.desc}
                  onClick={() => pickProduct(p.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {step === "products" && category?.skipBrands ? (
        <>
          <StepChrome
            crumbs={crumbs}
            onBack={back}
            title={category.label}
            intro="Pick a product, then add quantity to your quote."
            heroImg={category.heroImg}
          />
          <div className="mx-auto max-w-[1680px] px-5 py-12 md:px-10">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {directList.map((p) => (
                <ChoiceCard
                  key={p.id}
                  img={p.img}
                  title={p.label}
                  desc={p.desc}
                  onClick={() => pickProduct(p.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {step === "detail" ? (
        <>
          <div className="border-b border-bone/10 pt-28 md:pt-32">
            <div className="mx-auto max-w-[1680px] px-5 py-5 md:px-10">
              <BreadcrumbBar crumbs={crumbs} onBack={back} />
            </div>
          </div>
          <div className="mx-auto max-w-[1680px] px-5 py-10 md:px-10 md:py-14">
            {categoryId === "steel" && productId === "rods" && steelBrand ? (
              <DetailSteelRods brand={steelBrand} onAdd={addToQuote} />
            ) : null}
            {categoryId === "steel" && productId === "rings" && steelBrand ? (
              <DetailSteelRings brand={steelBrand} onAdd={addToQuote} />
            ) : null}
            {categoryId === "cement" && cementFamily ? (
              <DetailCement family={cementFamily} onAdd={addToQuote} />
            ) : null}
            {directProduct ? (
              <DetailSimple
                product={directProduct}
                categoryLabel={category?.label || ""}
                onAdd={addToQuote}
              />
            ) : null}
            {categoryId === "steel" && productId === "wire" ? (
              <DetailSimple
                product={{
                  id: "wire",
                  label: "Binding Wire",
                  desc: "Heat-treated, galvanised and PVC-coated binding wire.",
                  img: "/img/p-wire.png",
                  unit: "kg",
                }}
                brandLabel={steelBrand?.label || ""}
                categoryLabel="Steel & TMT"
                onAdd={addToQuote}
              />
            ) : null}
            {categoryId === "paints" && paintBrand ? (
              <DetailSimple
                product={{
                  id: "paint",
                  label: "Paints",
                  desc: "Wall putty, primers and coatings for interior and exterior use.",
                  img: "/img/p-paints.png",
                  unit: "litres",
                }}
                brandLabel={paintBrand.label}
                categoryLabel="Paints"
                onAdd={addToQuote}
              />
            ) : null}
          </div>
        </>
      ) : null}

      <QuoteDock
        items={quote}
        open={quoteOpen}
        setOpen={setQuoteOpen}
        onRemove={(id) => {
          setQuote((prev) => {
            const next = prev.filter((item) => item.id !== id);
            saveQuote(next);
            return next;
          });
        }}
        onClear={() => {
          setQuote([]);
          saveQuote([]);
        }}
      />

      {toast ? (
        <div className="fixed bottom-40 left-1/2 z-50 -translate-x-1/2 border border-bone/15 bg-ink px-5 py-3 font-mono text-[13px] uppercase tracking-[0.12em] text-bone shadow-lg md:bottom-10">
          {toast}
        </div>
      ) : null}
    </section>
  );
}
