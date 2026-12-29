/**
 * TMT weight charts.
 *
 * A TMT product can carry its own chart (saved from the yard desk in `product.tmtChart`).
 * Until it is edited, the built-in charts in data/catalog.js are used, so nothing changes.
 *
 * Saved as ordered lists, because the database re-sorts the keys of a JSON object:
 *   bars : [{ brand, sizes: [{ size, weight, pcs?, bundle?, price? }] }]
 *   rings: [{ brand, dias: [{ dia, sizes: [{ size, weight }] }] }]
 * The rest of the site reads them as objects (same shape as data/catalog.js):
 *   bars : { "TATA TMT": { "8": { pcs, bundle, weight, price }, ... } }
 *   rings: { "TIRUMALA": { "6": { "3 x 3": { weight }, ... } } }
 *
 * Bars: price is the selling rate per kg. Rings: price is the selling price per piece (blank = weight x the
 * product's rate per kg). pcs / bundle / price are optional.
 */

import { tmtBarOptions, tmtRingOptions, tmtRates } from "@/data/catalog";

const isPlain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function barsFromStored(stored) {
  if (!Array.isArray(stored) || !stored.length) return null;
  const chart = {};
  for (const entry of stored) {
    if (!isPlain(entry) || typeof entry.brand !== "string" || !Array.isArray(entry.sizes)) return null;
    const sizes = {};
    for (const row of entry.sizes) {
      if (!isPlain(row) || row.size == null || !("weight" in row)) return null;
      const { size, ...rest } = row;
      sizes[String(size)] = rest;
    }
    chart[entry.brand] = sizes;
  }
  return chart;
}

function ringsFromStored(stored) {
  if (!Array.isArray(stored) || !stored.length) return null;
  const chart = {};
  for (const entry of stored) {
    if (!isPlain(entry) || typeof entry.brand !== "string" || !Array.isArray(entry.dias)) return null;
    const dias = {};
    for (const group of entry.dias) {
      if (!isPlain(group) || group.dia == null || !Array.isArray(group.sizes)) return null;
      const sizes = {};
      for (const row of group.sizes) {
        if (!isPlain(row) || row.size == null || !("weight" in row)) return null;
        const { size, ...rest } = row;
        sizes[String(size)] = rest;
      }
      dias[String(group.dia)] = sizes;
    }
    chart[entry.brand] = dias;
  }
  return chart;
}

/** The bar chart for a catalogue item: its own saved chart, else the built-in one. */
export function barChartFor(item) {
  return barsFromStored(item?.tmtChart) || tmtBarOptions;
}

/** The ring chart for a catalogue item: its own saved chart, else the built-in one. */
export function ringChartFor(item) {
  return ringsFromStored(item?.tmtChart) || tmtRingOptions;
}

/** Selling rate per kg for one bar size: the size's own rate, then the product rate, then the sample rate. */
export function barRatePerKg(row, productRate, brand, size) {
  if (row?.price != null && Number.isFinite(Number(row.price))) return Number(row.price);
  if (productRate != null && productRate !== "" && Number.isFinite(Number(productRate))) return Number(productRate);
  return tmtRates[brand]?.[size]?.price ?? null;
}

/* ---------- Desk editor: chart <-> editable rows (all values are strings while typing) ---------- */

let counter = 0;
const rid = () => `t${Date.now().toString(36)}${(counter++).toString(36)}`;
const text = (value) => (value === null || value === undefined ? "" : String(value));

export function barBlocksFromChart(chart, productRate) {
  return Object.entries(chart).map(([brand, sizes]) => ({
    id: rid(),
    brand,
    rows: Object.entries(sizes).map(([size, row]) => ({
      id: rid(),
      size,
      pcs: text(row.pcs),
      bundle: text(row.bundle),
      weight: text(row.weight),
      price: text(barRatePerKg(row, productRate, brand, size)),
    })),
  }));
}

/** Does the unit typed in the desk mean "per kg"? (anything else = per piece) */
export const isPerKgUnit = (unit) => /kg|kilo/i.test(String(unit || ""));

const trim = (value, places) => String(Number(Number(value).toFixed(places)));

/**
 * Ring prices are saved per piece. In the desk they are shown and typed in the unit the desk chose:
 * per piece as saved, or per kg (price / weight). This converts the editable rows when the unit flips.
 */
export function convertRingPrices(blocks, toKg) {
  return blocks.map((block) => ({
    ...block,
    dias: block.dias.map((dia) => ({
      ...dia,
      rows: dia.rows.map((row) => {
        const price = Number(String(row.price || "").replace(/,/g, ""));
        const weight = Number(String(row.weight || "").replace(/,/g, ""));
        if (!String(row.price || "").trim() || !Number.isFinite(price) || !(weight > 0)) return row;
        return { ...row, price: toKg ? trim(price / weight, 2) : trim(price * weight, 4) };
      }),
    })),
  }));
}

export function ringBlocksFromChart(chart, perKg = false) {
  return Object.entries(chart).map(([brand, dias]) => ({
    id: rid(),
    brand,
    dias: Object.entries(dias).map(([dia, sizes]) => ({
      id: rid(),
      dia,
      rows: Object.entries(sizes).map(([size, row]) => ({
        id: rid(),
        size,
        weight: text(row.weight),
        price: perKg && row.price != null && Number(row.weight) > 0 ? trim(Number(row.price) / Number(row.weight), 2) : text(row.price),
      })),
    })),
  }));
}

export const blankBarRow = () => ({ id: rid(), size: "", pcs: "", bundle: "", weight: "", price: "" });
export const blankRingRow = () => ({ id: rid(), size: "", weight: "", price: "" });
export const blankBarBlock = () => ({ id: rid(), brand: "", rows: [blankBarRow()] });
export const blankRingDia = () => ({ id: rid(), dia: "", rows: [blankRingRow()] });
export const blankRingBlock = () => ({ id: rid(), brand: "", dias: [blankRingDia()] });

function number(value) {
  const raw = String(value ?? "").replace(/,/g, "").trim();
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}

/** Editable bar rows -> saved chart (ordered list), or { error } with a sentence the desk can show. */
export function barChartFromBlocks(blocks) {
  const chart = [];
  const brandsSeen = new Set();
  for (const block of blocks) {
    const brand = block.brand.trim();
    if (!brand) return { error: "Every brand needs a name." };
    if (brandsSeen.has(brand)) return { error: `${brand} is listed twice.` };
    brandsSeen.add(brand);
    const seen = new Set();
    const sizes = [];
    for (const row of block.rows) {
      const size = row.size.trim();
      const empty = !size && !row.pcs.trim() && !row.bundle.trim() && !row.weight.trim() && !row.price.trim();
      if (empty) continue;
      if (!size) return { error: `${brand}: a row has no size.` };
      if (seen.has(size)) return { error: `${brand}: size ${size} is listed twice.` };
      seen.add(size);
      const weight = number(row.weight);
      if (weight === null || Number.isNaN(weight) || weight <= 0) {
        return { error: `${brand} ${size} mm: enter the weight per rod in kg.` };
      }
      const pcs = number(row.pcs);
      const bundle = number(row.bundle);
      const price = number(row.price);
      if ([pcs, bundle, price].some(Number.isNaN)) {
        return { error: `${brand} ${size} mm: pieces, bundle weight and rate must be numbers.` };
      }
      const entry = { size, weight };
      if (pcs !== null) entry.pcs = pcs;
      if (bundle !== null) entry.bundle = bundle;
      if (price !== null) entry.price = price;
      sizes.push(entry);
    }
    if (!sizes.length) return { error: `${brand}: add at least one size.` };
    chart.push({ brand, sizes });
  }
  if (!chart.length) return { error: "Add at least one brand." };
  return { chart };
}

/** Editable ring rows -> saved chart (ordered list), or { error }. */
export function ringChartFromBlocks(blocks, perKg = false) {
  const chart = [];
  const brandsSeen = new Set();
  for (const block of blocks) {
    const brand = block.brand.trim();
    if (!brand) return { error: "Every brand needs a name." };
    if (brandsSeen.has(brand)) return { error: `${brand} is listed twice.` };
    brandsSeen.add(brand);
    const diasSeen = new Set();
    const dias = [];
    for (const group of block.dias) {
      const dia = group.dia.trim();
      const seen = new Set();
      const sizes = [];
      for (const row of group.rows) {
        const size = row.size.trim();
        if (!size && !row.weight.trim() && !String(row.price || "").trim()) continue;
        if (!dia) return { error: `${brand}: a bar diameter is missing.` };
        if (!size) return { error: `${brand} ${dia} mm: a row has no ring size.` };
        if (seen.has(size)) return { error: `${brand} ${dia} mm: size ${size} is listed twice.` };
        seen.add(size);
        const weight = number(row.weight);
        if (weight === null || Number.isNaN(weight) || weight <= 0) {
          return { error: `${brand} ${dia} mm ${size}: enter the weight per piece in kg.` };
        }
        const typed = number(row.price);
        if (Number.isNaN(typed)) return { error: `${brand} ${dia} mm ${size}: the price must be a number.` };
        // saved per piece, whichever unit it was typed in
        const price = typed !== null && perKg ? Number((typed * weight).toFixed(4)) : typed;
        sizes.push(price !== null ? { size, weight, price } : { size, weight });
      }
      if (!sizes.length) continue;
      if (diasSeen.has(dia)) return { error: `${brand}: diameter ${dia} mm is listed twice.` };
      diasSeen.add(dia);
      dias.push({ dia, sizes });
    }
    if (!dias.length) return { error: `${brand}: add at least one ring size.` };
    chart.push({ brand, dias });
  }
  if (!chart.length) return { error: "Add at least one brand." };
  return { chart };
}
