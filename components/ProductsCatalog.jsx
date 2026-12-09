"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  cementBrands,
  cementRates,
  formatInr,
  productRates,
  tileFlexVariants,
  tmtBarOptions,
  tmtBrands,
  tmtRates,
  tmtRingBrands,
  tmtRingOptions,
  tmtRingRatePerKg,
  tmtUnit,
} from "@/data/catalog";

const QUOTE_KEY = "agt.quote.v1";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "steel", label: "Steel & TMT" },
  { id: "cement", label: "Cement" },
  { id: "sand", label: "Sand" },
  { id: "masonry", label: "Bricks & blocks" },
  { id: "paints", label: "Paints" },
  { id: "waterproof", label: "Waterproofing" },
  { id: "tile", label: "Tile adhesives & grout" },
  { id: "joinery", label: "Doors & hardware" },
];

const BRAND_LOGOS = {
  "TATA TMT": "/brands/tata-tiscon.png",
  "AGNI TMT": "/brands/agni.png",
  "TIRUMALA TMT": "/brands/tirumala.png",
  TATA: "/brands/tata-tiscon.png",
  AGNI: "/brands/agni.png",
  TIRUMALA: "/brands/tirumala.png",
  "Ultratech PPC": "/brands/ultratech.png",
  "Ultratech Super": "/brands/ultratech.png",
  "Ultratech OPC": "/brands/ultratech.png",
  "Dalmia PPC": "/brands/dalmia.png",
  "Dalmia DSP": "/brands/dalmia.png",
  "Dalmia Weather 365": "/brands/dalmia.png",
  "Ramco PPC": "/brands/ramco-supergrade.png",
  "Ramco Crete": "/brands/ramco-supergrade.png",
  "Ramco Plaster": "/brands/ramco-supergrade.png",
};

/** Flat catalogue — everything on one page */
const ITEMS = [
  ...tmtBrands.map((brand) => ({
    id: `tmt-bar-${brand}`,
    group: "steel",
    kind: "tmt-bar",
    title: brand,
    desc: "High-strength TMT rods.",
    img: "/img/p-tmt.jpg",
    logo: BRAND_LOGOS[brand],
  })),
  ...tmtRingBrands.map((brand) => ({
    id: `tmt-ring-${brand}`,
    group: "steel",
    kind: "tmt-ring",
    title: `${brand} Rings`,
    desc: "Pre-bent rings for columns and beams.",
    img:
      brand === "TATA"
        ? "/img/p-rings-tata.jpg"
        : brand === "AGNI"
          ? "/img/p-rings-agni.jpg"
          : "/img/p-rings.png",
    logo: BRAND_LOGOS[brand],
    ringKey: brand,
  })),
  {
    id: "binding-wire",
    group: "steel",
    kind: "simple",
    title: "Binding Wire",
    desc: "Heat-treated, galvanised and PVC-coated options.",
    img: "/img/p-wire.png",
  },
  ...cementBrands.map((brand) => ({
    id: `cement-${brand}`,
    group: "cement",
    kind: "cement",
    title: brand,
    desc: "Bagged cement, ready to load.",
    img: "/img/p-cement.png",
    logo: BRAND_LOGOS[brand],
    brand,
  })),
  {
    id: "msand",
    group: "sand",
    kind: "simple",
    title: "M-Sand",
    desc: "Manufactured sand for high-compression concrete.",
    img: "/img/p-msand.png",
  },
  {
    id: "psand",
    group: "sand",
    kind: "simple",
    title: "P-Sand",
    desc: "Plastering sand, 0–2.36 mm, ready for mortar.",
    img: "/img/p-psand.png",
  },
  {
    id: "jalli",
    group: "sand",
    kind: "simple",
    title: "Jalli",
    desc: "Crushed aggregate for concrete and RCC work.",
    img: "/img/p-jalli.webp",
  },
  {
    id: "bricks",
    group: "masonry",
    kind: "simple",
    title: "Bricks",
    desc: "Clay, fly-ash and wire-cut bricks.",
    img: "/img/p-bricks.jpg",
  },
  {
    id: "blocks",
    group: "masonry",
    kind: "simple",
    title: "Cement Bricks / Solid Blocks",
    desc: "Solid, hollow and cellular blocks.",
    img: "/img/p-blocks.webp",
  },
  {
    id: "paints",
    group: "paints",
    kind: "simple",
    title: "Paints",
    desc: "Berger · Asian Paints · True Care · Smart Care",
    img: "/img/p-paints.png",
    options: ["Berger", "Asian Paints", "True Care", "Smart Care"],
  },
  {
    id: "waterproofing",
    group: "waterproof",
    kind: "simple",
    title: "Waterproofing",
    desc: "Integral compounds, SBR agents and elastomeric coatings.",
    img: "/img/p-waterproof.png",
  },
  {
    id: "bitu-pro",
    group: "waterproof",
    kind: "simple",
    title: "Bitu Pro",
    desc: "Bitumen coating for terraces, roofs and basements.",
    img: "/img/p-bitu.png",
  },
  {
    id: "wp-compound",
    group: "waterproof",
    kind: "simple",
    title: "Waterproofing Compound",
    desc: "Mixed with cement for denser plaster and concrete.",
    img: "/img/p-compound.png",
  },
  {
    id: "weather-pro",
    group: "waterproof",
    kind: "simple",
    title: "Weather Pro",
    desc: "Integral compound for site-mixed concrete and mortar.",
    img: "/img/p-weather.png",
  },
  {
    id: "seal-dry",
    group: "waterproof",
    kind: "simple",
    title: "Seal & Dry",
    desc: "SBR bonding agent and waterproof coating.",
    img: "/img/p-sealdry.png",
  },
  {
    id: "hiflex",
    group: "waterproof",
    kind: "simple",
    title: "Seal & Dry Hi-Flex",
    desc: "Two-component elastomeric coating for wet areas.",
    img: "/img/p-hiflex.png",
  },
  {
    id: "tile-fixo",
    group: "tile",
    kind: "simple",
    title: "Tile Fixo",
    desc: "Polymer-modified adhesive for vitrified tiles.",
    img: "/img/p-tilefixo.png",
  },
  {
    id: "tile-flex",
    group: "tile",
    kind: "simple",
    title: "Tile Flex",
    desc: "Tile Flex VT / NT adhesives in grey and white.",
    img: "/img/p-tile-flex.png",
    options: [...tileFlexVariants],
  },
  {
    id: "tile-grout",
    group: "tile",
    kind: "simple",
    title: "Tile Grout",
    desc: "1 kg packs in white, brown, ivory, grey, blue and terracotta.",
    img: "/img/p-tilegrout.jpg",
  },
  {
    id: "epoxy-grout",
    group: "tile",
    kind: "simple",
    title: "Epoxy Grout",
    desc: "1 kg packs in white, blue, brown, grey and gold.",
    img: "/img/p-epoxygrout.jpg",
  },
  {
    id: "doors",
    group: "joinery",
    kind: "simple",
    title: "Doors",
    desc: "Wooden doors in over 650 designs.",
    img: "/img/p-doors.jpg",
  },
  {
    id: "windows",
    group: "joinery",
    kind: "simple",
    title: "Windows",
    desc: "Teak, oak and designer wooden windows.",
    img: "/img/p-window.jpg",
  },
  {
    id: "gates",
    group: "joinery",
    kind: "simple",
    title: "Gates",
    desc: "Front entry gates in a range of designs.",
    img: "/img/p-gate.jpg",
  },
  {
    id: "hardware",
    group: "joinery",
    kind: "simple",
    title: "Hardware",
    desc: "Handles, hinges, latches and metal fixtures.",
    img: "/img/p-hardware.jpg",
  },
];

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

function fieldClass() {
  return "w-full min-w-0 rounded-lg border border-bone/15 bg-ink-700 px-2.5 py-2.5 text-base text-bone outline-none focus:border-steel sm:px-3 sm:text-sm";
}

function FieldLabel({ children }) {
  return (
    <span className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-bone-500 sm:text-[12px] sm:tracking-[0.14em]">
      {children}
    </span>
  );
}

function RateValue({ price, unit }) {
  return (
    <div className={`${fieldClass()} flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5`}>
      <span className="font-semibold text-steel">{price || "—"}</span>
      {price && unit ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-bone-500 sm:text-[11px] sm:tracking-[0.1em]">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

function AddQuoteButton({ onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-steel px-4 py-3 font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span aria-hidden>+</span> Add to Quote
    </button>
  );
}

function CardShell({ img, logo, title, desc, children }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-bone/10 bg-ink transition-[border-color,box-shadow] duration-300 hover:border-steel/55 hover:shadow-[0_0_0_1px_rgb(var(--c-steel)/0.35),0_0_28px_rgb(var(--c-steel)/0.22)]">
      <div className="relative aspect-[5/3] overflow-hidden border-b border-bone/10 bg-ink-700">
        {img ? (
          <Image
            src={img}
            alt={title}
            fill
            sizes="(max-width:768px) 100vw, 33vw"
            className="object-contain p-4"
          />
        ) : null}
        {logo ? (
          <div className="absolute left-3 top-3 rounded-sm bg-white/95 p-1.5 shadow-sm">
            <Image src={logo} alt="" width={72} height={28} className="h-7 w-auto object-contain" />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-[20px] leading-tight text-bone sm:text-[22px]">{title}</h3>
        {desc ? <p className="mt-1 text-[13px] leading-relaxed text-bone-500">{desc}</p> : null}
        <div className="mt-4 flex flex-1 flex-col sm:mt-5">{children}</div>
      </div>
    </article>
  );
}

function TmtBarCard({ item, onAdd }) {
  const brand = item.title;
  const sizes = Object.keys(tmtBarOptions[brand] || {});
  const [size, setSize] = useState(sizes[0] || "8");
  const [qty, setQty] = useState("1");
  const row = tmtBarOptions[brand]?.[size];
  const rate = tmtRates[brand]?.[size];
  const price = formatInr(rate?.price);

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <label className="block min-w-0">
          <FieldLabel>Size (mm)</FieldLabel>
          <select className={fieldClass()} value={size} onChange={(e) => setSize(e.target.value)}>
            {sizes.map((mm) => (
              <option key={mm} value={mm}>
                {mm} mm
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0">
          <FieldLabel>Weight / Rod</FieldLabel>
          <div className={`${fieldClass()} flex items-center text-bone-600`}>
            {row?.weight != null ? `${row.weight} kg` : "—"}
          </div>
        </div>
        <div className="min-w-0">
          <FieldLabel>Rate</FieldLabel>
          <RateValue price={price} unit={tmtUnit} />
        </div>
        <label className="block min-w-0">
          <FieldLabel>Quantity (Rods)</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1}
          onClick={() =>
            onAdd({
              id: `tmt-bar-${brand}-${size}-${Date.now()}`,
              title: "TMT Bars",
              brand,
              size: `${size} mm`,
              weight: row?.weight != null ? `${row.weight} kg/rod` : "",
              qty: String(qty),
              unit: "rods",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function TmtRingCard({ item, onAdd }) {
  const brand = item.ringKey;
  const barSizes = Object.keys(tmtRingOptions[brand] || {});
  const [barMm, setBarMm] = useState(barSizes[0] || "8");
  const sizeMap = tmtRingOptions[brand]?.[barMm] || {};
  const sizes = Object.keys(sizeMap);
  const [size, setSize] = useState(sizes[0] || "");
  const [qty, setQty] = useState("1");

  useEffect(() => {
    const next = Object.keys(tmtRingOptions[brand]?.[barMm] || {});
    if (!next.includes(size)) setSize(next[0] || "");
  }, [brand, barMm, size]);

  const weight = sizeMap[size]?.weight;
  const piecePrice = weight != null ? Number((weight * tmtRingRatePerKg).toFixed(2)) : null;
  const price = formatInr(piecePrice);

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <label className="block min-w-0">
          <FieldLabel>Bar (mm)</FieldLabel>
          <select className={fieldClass()} value={barMm} onChange={(e) => setBarMm(e.target.value)}>
            {barSizes.map((mm) => (
              <option key={mm} value={mm}>
                {mm} mm
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <FieldLabel>Size</FieldLabel>
          <select className={fieldClass()} value={size} onChange={(e) => setSize(e.target.value)}>
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0">
          <FieldLabel>Weight</FieldLabel>
          <div className={`${fieldClass()} flex items-center text-bone-600`}>
            {weight != null ? `${weight} kg` : "—"}
          </div>
        </div>
        <div className="min-w-0">
          <FieldLabel>Rate</FieldLabel>
          <RateValue price={price} unit="per piece" />
        </div>
        <label className="col-span-2 block min-w-0">
          <FieldLabel>Quantity</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1 || !size}
          onClick={() =>
            onAdd({
              id: `tmt-ring-${brand}-${barMm}-${size}-${Date.now()}`,
              title: "TMT Rings",
              brand,
              size: `${barMm} mm · ${size}`,
              weight: weight != null ? `${weight} kg` : "",
              qty: String(qty),
              unit: "pcs",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function CementCard({ item, onAdd }) {
  const [qty, setQty] = useState("1");
  const rate = cementRates[item.brand] || { price: null, unit: "per bag" };
  const price = formatInr(rate.price);

  return (
    <CardShell img={item.img} logo={item.logo} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <FieldLabel>Rate / Bag</FieldLabel>
          <RateValue price={price} unit={rate.unit} />
        </div>
        <label className="block min-w-0">
          <FieldLabel>Quantity (Bags)</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1}
          onClick={() =>
            onAdd({
              id: `cement-${item.brand}-${Date.now()}`,
              title: "Cement",
              brand: item.brand,
              size: "",
              weight: "",
              qty: String(qty),
              unit: "bags",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function SimpleCard({ item, onAdd }) {
  const options = item.options || [];
  const [option, setOption] = useState(options[0] || "");
  const [qty, setQty] = useState("1");
  const rate = productRates[item.title] || { price: null, unit: "" };
  const price = formatInr(rate.price);

  return (
    <CardShell img={item.img} title={item.title} desc={item.desc}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {options.length ? (
          <label className="col-span-2 block min-w-0">
            <FieldLabel>Option</FieldLabel>
            <select className={fieldClass()} value={option} onChange={(e) => setOption(e.target.value)}>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="min-w-0">
          <FieldLabel>Rate</FieldLabel>
          <RateValue price={price} unit={rate.unit} />
        </div>
        <label className="block min-w-0">
          <FieldLabel>Quantity</FieldLabel>
          <input
            type="number"
            min="1"
            className={fieldClass()}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-auto pt-5">
        <AddQuoteButton
          disabled={!qty || Number(qty) < 1}
          onClick={() =>
            onAdd({
              id: `${item.id}-${option || "std"}-${Date.now()}`,
              title: item.title,
              brand: option || "",
              size: "",
              weight: "",
              qty: String(qty),
              unit: rate.unit || "units",
            })
          }
        />
      </div>
    </CardShell>
  );
}

function QuoteDock({ items, open, setOpen, onRemove, onClear }) {
  const count = items.length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-4 z-50 inline-flex max-w-[calc(100vw-5.75rem)] items-center gap-2 rounded-lg bg-steel px-4 py-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-white shadow-lg sm:bottom-6 sm:left-auto sm:right-5 sm:max-w-none sm:gap-2.5 sm:px-5 sm:text-[13px] md:bottom-8 md:right-8"
      >
        My Quote ({count})
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60]">
          <button type="button" aria-label="Close quote" className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[min(88vh,640px)] w-full flex-col rounded-t-2xl border-t border-bone/10 bg-ink-800 pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-8 md:right-8 md:max-h-[80vh] md:w-[420px] md:rounded-xl md:border md:pb-0">
            <div className="flex items-center justify-between border-b border-bone/10 px-4 py-4 sm:px-5">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-[0.16em] text-bone">
                My Quote ({count})
              </p>
              <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-2 font-mono text-[13px] uppercase tracking-[0.12em] text-bone-500">
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {count === 0 ? (
                <p className="text-sm text-bone-500">No items yet.</p>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li key={item.id} className="rounded-lg border border-bone/10 bg-ink p-3.5 sm:p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-lg text-bone">{item.title}</p>
                          <p className="mt-1 break-words text-[13px] text-bone-500">
                            {[item.brand, item.size, item.weight].filter(Boolean).join(" · ")}
                          </p>
                          <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-bone-600">
                            Qty {item.qty} {item.unit}
                          </p>
                        </div>
                        <button type="button" onClick={() => onRemove(item.id)} className="shrink-0 min-h-11 font-mono text-[12px] uppercase text-bone-500">
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-3 border-t border-bone/10 p-4 sm:p-5">
              {count ? (
                <button
                  type="button"
                  onClick={onClear}
                  className="w-full rounded-lg border border-bone/15 px-4 py-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-bone-600"
                >
                  Clear quote
                </button>
              ) : null}
              <Link
                href="/contact#enquiry"
                onClick={() => setOpen(false)}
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

export default function ProductsCatalog() {
  const [filter, setFilter] = useState("all");
  const [quote, setQuote] = useState([]);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    setQuote(loadQuote());
  }, []);

  const list = useMemo(() => {
    if (filter === "all") return ITEMS;
    return ITEMS.filter((item) => item.group === filter);
  }, [filter]);

  const addToQuote = useCallback((item) => {
    setQuote((prev) => {
      const next = [...prev, item];
      saveQuote(next);
      return next;
    });
    setToast("Added to quote");
    window.setTimeout(() => setToast(""), 1800);
  }, []);

  return (
    <>
      <section className="bg-ink-800 pb-36 pt-24 sm:pt-28 md:pb-32 md:pt-36">
        <div className="mx-auto max-w-[1680px] px-4 sm:px-5 md:px-10">
          <div className="border-b border-bone/10 pb-6 sm:pb-8">
            <p className="eyebrow mb-3">Our range</p>
            <h2 className="display max-w-[18ch] text-[clamp(2rem,8vw,2.75rem)] leading-[1.05] text-bone md:text-[2.4vw]">
              What we stock.
            </h2>
            <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-bone-600 sm:mt-4">
              Browse the full range on one page — pick size and quantity, add lines to your quote,
              then send an enquiry when you are ready to load.
            </p>
          </div>

          <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:mt-8 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((f) => {
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-lg border px-3.5 py-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] transition-[border-color,box-shadow,color] duration-300 sm:px-5 sm:text-[13px] sm:tracking-[0.12em] md:text-[14px] ${
                    on
                      ? "border-steel bg-steel text-white shadow-[0_0_0_1px_rgb(var(--c-steel)/0.35),0_0_20px_rgb(var(--c-steel)/0.18)]"
                      : "border-bone/15 bg-ink text-bone-600 hover:border-steel/55 hover:text-bone hover:shadow-[0_0_0_1px_rgb(var(--c-steel)/0.35),0_0_20px_rgb(var(--c-steel)/0.22)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {list.map((item) => {
              if (item.kind === "tmt-bar") return <TmtBarCard key={item.id} item={item} onAdd={addToQuote} />;
              if (item.kind === "tmt-ring") return <TmtRingCard key={item.id} item={item} onAdd={addToQuote} />;
              if (item.kind === "cement") return <CementCard key={item.id} item={item} onAdd={addToQuote} />;
              return <SimpleCard key={item.id} item={item} onAdd={addToQuote} />;
            })}
          </div>
        </div>
      </section>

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
        <div className="fixed bottom-24 left-1/2 z-50 w-[min(92vw,22rem)] -translate-x-1/2 rounded-lg border border-bone/15 bg-ink px-4 py-3 text-center font-mono text-[12px] uppercase tracking-[0.12em] text-bone shadow-lg sm:w-auto sm:px-5 sm:text-[13px] md:bottom-10">
          {toast}
        </div>
      ) : null}
    </>
  );
}
