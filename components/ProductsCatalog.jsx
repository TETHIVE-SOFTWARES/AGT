"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  cementBrands,
  cementRates,
  formatInr,
  productRates,
  tmtBarOptions,
  tmtBrands,
  tmtRates,
  tmtRingBrands,
  tmtRingOptions,
  tmtUnit,
} from "@/data/catalog";
import { getProducts } from "@/lib/api";

const CATEGORIES = [
  { id: "steel", label: "Steel & TMT" },
  { id: "cement", label: "Cement" },
  { id: "masonry", label: "Sand & masonry" },
  { id: "tile", label: "Tile adhesives & grout" },
  { id: "waterproof", label: "Waterproofing & chemicals" },
  { id: "paints", label: "Paints" },
  { id: "joinery", label: "Doors & hardware" },
];

const CATEGORY_TITLES = {
  steel: ["TMT Bars", "TMT Rings", "Binding Wire"],
  cement: ["Cement"],
  masonry: ["Jalli", "M-Sand", "P-Sand", "Bricks", "Cement Bricks / Solid Blocks"],
  tile: ["Tile Flexo", "Tile Grout", "Epoxy Grout"],
  waterproof: [
    "Waterproofing",
    "Bitu Pro",
    "Waterproofing Compound",
    "Weather Pro",
    "Seal & Dry",
    "Seal & Dry Hi-Flex",
  ],
  paints: ["Paints"],
  joinery: ["Doors", "Windows", "Gates", "Hardware"],
};

const BRAND_LOGOS = {
  "TATA TMT": "/brands/tata-tiscon.png",
  "AGNI TMT": "/brands/agni.png",
  "TIRUMALA TMT": "/brands/tirumala.png",
  TATA: "/brands/tata-tiscon.png",
  AGNI: "/brands/agni.png",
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

function splitBrands(brands) {
  if (!brands) return [];
  return brands
    .split(/[·|,]/)
    .map((b) => b.trim())
    .filter(Boolean);
}

function fieldClass() {
  return "w-full border border-bone/15 bg-ink-700 px-3 py-2.5 text-sm text-bone outline-none transition-colors focus:border-steel";
}

function FieldLabel({ children }) {
  return (
    <span className="mb-1.5 block font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-500">
      {children}
    </span>
  );
}

function RateCell({ price, unit }) {
  const shown = formatInr(price);
  if (shown) {
    return (
      <div>
        <p className="text-sm font-semibold text-bone">{shown}</p>
        {unit ? <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-bone-500">{unit}</p> : null}
      </div>
    );
  }
  return (
    <span className="text-sm font-semibold text-steel underline-offset-2 hover:underline">Request Price</span>
  );
}

function TmtBarCard({ brand, productImg }) {
  const sizes = Object.keys(tmtBarOptions[brand] || {});
  const [size, setSize] = useState(sizes[0] || "8");
  const [qty, setQty] = useState("1");
  const row = tmtBarOptions[brand]?.[size];
  const rate = tmtRates[brand]?.[size];
  const logo = BRAND_LOGOS[brand];

  return (
    <article className="flex h-full flex-col overflow-hidden border border-bone/10 bg-ink">
      <div className="relative aspect-[5/3] overflow-hidden border-b border-bone/10 bg-ink-700">
        <Image
          src={productImg || "/img/p-tmt.jpg"}
          alt={brand}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
        />
        {logo ? (
          <div className="absolute left-3 top-3 rounded-sm bg-white/95 p-1.5 shadow-sm">
            <Image src={logo} alt="" width={72} height={28} className="h-7 w-auto object-contain" />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[22px] leading-tight text-bone">{brand}</h3>
        <p className="mt-1 text-[13px] text-bone-500">High-strength TMT rods.</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label className="block">
            <FieldLabel>Size (mm)</FieldLabel>
            <select className={fieldClass()} value={size} onChange={(e) => setSize(e.target.value)}>
              {sizes.map((mm) => (
                <option key={mm} value={mm}>
                  {mm} mm
                </option>
              ))}
            </select>
          </label>
          <div>
            <FieldLabel>Weight / Rod</FieldLabel>
            <div className={`${fieldClass()} flex items-center text-bone-600`}>
              {row?.weight != null ? `${row.weight} kg` : "—"}
            </div>
          </div>
          <div>
            <FieldLabel>Rate / Rod</FieldLabel>
            <div className={`${fieldClass()} flex items-center`}>
              <RateCell price={rate?.price} unit={tmtUnit} />
            </div>
          </div>
          <label className="block">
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
      </div>
    </article>
  );
}

function TmtRingCard({ brand, productImg }) {
  const barSizes = Object.keys(tmtRingOptions[brand] || {});
  const [barMm, setBarMm] = useState(barSizes[0] || "8");
  const sizeMap = tmtRingOptions[brand]?.[barMm] || {};
  const sizes = Object.keys(sizeMap);
  const [size, setSize] = useState(sizes[0] || "");
  const [qty, setQty] = useState("1");

  useEffect(() => {
    const nextSizes = Object.keys(tmtRingOptions[brand]?.[barMm] || {});
    if (!nextSizes.includes(size)) setSize(nextSizes[0] || "");
  }, [brand, barMm, size]);

  const weight = sizeMap[size]?.weight;
  const logo = BRAND_LOGOS[brand];

  return (
    <article className="flex h-full flex-col overflow-hidden border border-bone/10 bg-ink">
      <div className="relative aspect-[5/3] overflow-hidden border-b border-bone/10 bg-ink-700">
        <Image
          src={productImg || "/img/p-rings.png"}
          alt={`${brand} TMT Rings`}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
        />
        {logo ? (
          <div className="absolute left-3 top-3 rounded-sm bg-white/95 p-1.5 shadow-sm">
            <Image src={logo} alt="" width={72} height={28} className="h-7 w-auto object-contain" />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[22px] leading-tight text-bone">{brand} Rings</h3>
        <p className="mt-1 text-[13px] text-bone-500">Pre-bent rings for columns and beams.</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label className="block">
            <FieldLabel>Bar (mm)</FieldLabel>
            <select className={fieldClass()} value={barMm} onChange={(e) => setBarMm(e.target.value)}>
              {barSizes.map((mm) => (
                <option key={mm} value={mm}>
                  {mm} mm
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <FieldLabel>Size</FieldLabel>
            <select className={fieldClass()} value={size} onChange={(e) => setSize(e.target.value)}>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <div>
            <FieldLabel>Weight</FieldLabel>
            <div className={`${fieldClass()} flex items-center text-bone-600`}>
              {weight != null ? `${weight} kg` : "—"}
            </div>
          </div>
          <div>
            <FieldLabel>Rate</FieldLabel>
            <div className={`${fieldClass()} flex items-center`}>
              <RateCell price={null} unit="per piece" />
            </div>
          </div>
          <label className="col-span-2 block">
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

      </div>
    </article>
  );
}

function CementCard({ brand, productImg }) {
  const [qty, setQty] = useState("1");
  const rate = cementRates[brand] || { price: null, unit: "per bag" };
  const logo = BRAND_LOGOS[brand];

  return (
    <article className="flex h-full flex-col overflow-hidden border border-bone/10 bg-ink">
      <div className="relative aspect-[5/3] overflow-hidden border-b border-bone/10 bg-ink-700">
        <Image
          src={productImg || "/img/p-cement.png"}
          alt={brand}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-contain p-6"
        />
        {logo ? (
          <div className="absolute left-3 top-3 rounded-sm bg-white/95 p-1.5 shadow-sm">
            <Image src={logo} alt="" width={72} height={28} className="h-7 w-auto object-contain" />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[22px] leading-tight text-bone">{brand}</h3>
        <p className="mt-1 text-[13px] text-bone-500">Bagged cement, ready to load.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Rate / Bag</FieldLabel>
            <div className={`${fieldClass()} flex items-center`}>
              <RateCell price={rate.price} unit={rate.unit} />
            </div>
          </div>
          <label className="block">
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
      </div>
    </article>
  );
}

function GenericCard({ product }) {
  const brandOptions = splitBrands(product.brands);
  const [brand, setBrand] = useState(brandOptions[0] || "");
  const [qty, setQty] = useState("1");
  const rate = productRates[product.title] || { price: null, unit: "" };

  return (
    <article className="flex h-full flex-col overflow-hidden border border-bone/10 bg-ink">
      <div className="relative aspect-[5/3] overflow-hidden border-b border-bone/10 bg-ink-700">
        <Image
          src={product.img}
          alt={product.title}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-contain p-5"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[22px] leading-tight text-bone">{product.title}</h3>
        {product.desc ? (
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-bone-500">{product.desc}</p>
        ) : null}

        <div className="mt-5 grid grid-cols-2 gap-3">
          {brandOptions.length ? (
            <label className="block">
              <FieldLabel>Brand / Option</FieldLabel>
              <select className={fieldClass()} value={brand} onChange={(e) => setBrand(e.target.value)}>
                {brandOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div>
            <FieldLabel>Rate</FieldLabel>
            <div className={`${fieldClass()} flex items-center`}>
              <RateCell price={rate.price} unit={rate.unit} />
            </div>
          </div>
          <label className="block">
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
      </div>
    </article>
  );
}

export default function ProductsCatalog() {
  const [category, setCategory] = useState("steel");
  const [products, setProducts] = useState([]);

  useEffect(() => {
    getProducts().then(setProducts);
  }, []);

  const byTitle = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.title] = p;
    });
    return map;
  }, [products]);

  const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label || "";

  const steelRods = category === "steel" ? tmtBrands : [];
  const steelRings =
    category === "steel"
      ? tmtRingBrands
      : [];
  const showWire = category === "steel";

  const cementList = category === "cement" ? cementBrands : [];

  const genericList =
    category !== "steel" && category !== "cement"
      ? products.filter((p) => (CATEGORY_TITLES[category] || []).includes(p.title))
      : [];

  return (
    <section className="bg-ink-800 pb-24 pt-10 md:pb-32 md:pt-14">
      <div className="mx-auto max-w-[1680px] px-5 md:px-10">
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

        <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((c) => {
            const on = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`shrink-0 border px-5 py-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] transition-colors md:text-[14px] ${
                  on
                    ? "border-steel bg-steel text-white"
                    : "border-bone/15 bg-ink text-bone-600 hover:border-bone/35 hover:text-bone"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10">
          <h3 className="font-display text-[28px] leading-tight text-bone md:text-[32px]">
            {categoryLabel}
          </h3>
          <p className="mt-2 text-sm text-bone-500">
            Check sizes, weights and rates for each line.
          </p>

          {category === "steel" ? (
            <div className="mt-8 space-y-6">
              {steelRods.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {steelRods.map((brand) => (
                    <TmtBarCard
                      key={brand}
                      brand={brand}
                      productImg={byTitle["TMT Bars"]?.img}
                    />
                  ))}
                </div>
              ) : null}

              {steelRings.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {steelRings.map((brand) => (
                    <TmtRingCard
                      key={brand}
                      brand={brand}
                      productImg={byTitle["TMT Rings"]?.img}
                    />
                  ))}
                </div>
              ) : null}

              {showWire && byTitle["Binding Wire"] ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  <GenericCard product={byTitle["Binding Wire"]} />
                </div>
              ) : null}
            </div>
          ) : null}

          {category === "cement" ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {cementList.map((brand) => (
                <CementCard
                  key={brand}
                  brand={brand}
                  productImg={byTitle.Cement?.img}
                />
              ))}
            </div>
          ) : null}

          {category !== "steel" && category !== "cement" ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {genericList.map((product) => (
                <GenericCard key={product.id || product.n} product={product} />
              ))}
            </div>
          ) : null}

          {category !== "steel" &&
          category !== "cement" &&
          !genericList.length ? (
            <p className="mt-10 text-sm text-bone-500">No products in this category yet.</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
