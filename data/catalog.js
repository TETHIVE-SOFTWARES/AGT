/**
 * Catalogue helpers for /products rates and the contact enquiry form.
 * Weight charts from the yard sheets. Rates filled later — omit for now.
 */

export const cementBrands = [
  "Ultratech PPC",
  "Ultratech Super",
  "Ultratech OPC",
  "Dalmia PPC",
  "Dalmia DSP",
  "Dalmia Weather 365",
  "Ramco Super Grade",
  "Ramco Eco Plaster",
  "Ramco Supercrete",
];

/** Contact enquiry only — no catalogue image yet. */
export const tileFlexVariants = [
  "TileFlex VT Grey",
  "TileFlex VT White",
  "TileFlex NT Grey",
  "TileFlex NT White",
];

/** Pack sizes for waterproofing / coating products. */
export const weatherProPacks = ["1 Liter", "5 Liter", "10 Liter", "20 Liter"];
export const bituProPacks = ["4 Liter", "20 Liter"];
export const sealDryPacks = ["1 Liter", "5 Liter"];
export const sealDry5PlusPacks = ["1 Liter", "5 Liter"];
export const hiFlexPacks = ["12 kg", "24 kg"];

/** @deprecated Kept for older saved enquiry drafts that still cascade Bitu Pro lines. */
export const bituProLines = {
  "Weather Pro": [...weatherProPacks],
  "Seal & Dry SBR": [...sealDryPacks],
  "Seal & Dry 5 plus": [...sealDryPacks],
};

export const bituProLineNames = Object.keys(bituProLines);

/** Sample yard rates for UI — replace with live rates later. */
const cementSamplePrices = {
  "Ultratech PPC": 390,
  "Ultratech Super": 410,
  "Ultratech OPC": 420,
  "Dalmia PPC": 380,
  "Dalmia DSP": 395,
  "Dalmia Weather 365": 405,
  "Ramco Super Grade": 375,
  "Ramco Eco Plaster": 385,
  "Ramco Supercrete": 380,
};

/** @type {Record<string, { mrp: number | null, price: number | null, unit: string }>} */
export const cementRates = Object.fromEntries(
  cementBrands.map((brand) => {
    const price = cementSamplePrices[brand] ?? 380;
    return [brand, { mrp: Math.round(price * 1.08), price, unit: "per bag" }];
  })
);

/**
 * TMT Bars — AGNI / TATA from the weight list.
 * pcs = pieces per bundle, bundle = normal bundle weight (kg), weight = kg per rod.
 */
export const tmtBarOptions = {
  "TATA TMT": {
    "8": { pcs: 12, bundle: 56.88, weight: 4.74 },
    "10": { pcs: 8, bundle: 59.23, weight: 7.4 },
    "12": { pcs: 6, bundle: 63.94, weight: 10.66 },
    "16": { pcs: 3, bundle: 56.88, weight: 18.96 },
    "20": { pcs: 2, bundle: 59.28, weight: 29.64 },
    "25": { pcs: 1, bundle: 46.2, weight: 46.2 },
  },
  "AGNI TMT": {
    "8": { pcs: 10, bundle: 46.1, weight: 4.61 },
    "10": { pcs: 7, bundle: 50.4, weight: 7.2 },
    "12": { pcs: 5, bundle: 52.5, weight: 10.5 },
    "16": { pcs: 3, bundle: 56, weight: 18.66 },
    "20": { pcs: 2, bundle: 59, weight: 29.5 },
    "25": { pcs: 1, bundle: 46, weight: 46 },
  },
  "TIRUMALA TMT": {
    "8": { weight: 4.62 },
    "10": { weight: 7.14 },
    "12": { weight: 10.38 },
    "16": { weight: 18.54 },
  },
};

export const tmtBrands = Object.keys(tmtBarOptions);

export const tmtSizesMm = ["8", "10", "12", "16", "20", "25"];

/** Sample TMT rates (₹/kg) by brand — UI placeholders until live rates land. */
const tmtSamplePerKg = {
  "TATA TMT": 62,
  "AGNI TMT": 58,
  "TIRUMALA TMT": 56,
};

/** brand → size mm → { mrp, price } */
export const tmtRates = Object.fromEntries(
  tmtBrands.map((brand) => {
    const perKg = tmtSamplePerKg[brand] ?? 58;
    return [
      brand,
      Object.fromEntries(
        tmtSizesMm.map((mm, i) => {
          const price = Number((perKg + i * 0.4).toFixed(2));
          return [mm, { mrp: Number((price * 1.06).toFixed(2)), price }];
        })
      ),
    ];
  })
);

export const tmtUnit = "per kg";

/** Sample TMT ring rate ₹/kg — piece price = weight × this. */
export const tmtRingRatePerKg = 64;

/**
 * TMT Rings — yard ring weight list (kg per piece).
 * brand → bar mm → size label → weight
 */
const ringWeights = {
  "8": {
    "10 x 10": 0.394,
    "10 x 3": 0.288,
    "10 x 4": 0.304,
    "10 x 7": 0.36,
    "12 x 7": 0.37,
    "15 x 4": 0.348,
    "15 x 7": 0.46,
    "7 x 3": 0.234,
    "7 x 4": 0.172,
    "7 x 7": 0.264,
    "13 x 7": 0.43,
    "13 x 4": 0.392,
  },
  "6": {
    "4 x 4": 0.084,
    "7 x 4": 0.128,
    "7 x 3": 0.126,
    "3 x 3": 0.08,
    "10 x 3": 0.146,
  },
};

/** Tirumala rings — 6 mm only, sizes 3×3 and 4×4. */
function ringBrandMapLimited() {
  return {
    "6": {
      "3 x 3": { weight: ringWeights["6"]["3 x 3"] },
      "4 x 4": { weight: ringWeights["6"]["4 x 4"] },
    },
  };
}

export const tmtRingOptions = {
  TIRUMALA: ringBrandMapLimited(),
};

export const tmtRingBrands = Object.keys(tmtRingOptions);

export function tmtBarDetailLabel(sizeMm, row) {
  if (!row || row.weight == null) return `${sizeMm} mm`;
  if (row.pcs == null || row.bundle == null) return `${sizeMm} mm (${row.weight} kg/rod)`;
  return `${sizeMm} mm (${row.pcs} pcs/bundle · ${row.bundle} kg bundle · ${row.weight} kg/rod)`;
}

export function tmtRingDetailLabel(size, row) {
  if (!row || row.weight == null) return size;
  return `${size} (${row.weight} kg)`;
}

/**
 * Flat rates for catalogue items.
 * Keys match `products[].title` from lib/data.js.
 */
/** Sample catalogue prices for UI — replace with live rates later. */
export const productRates = {
  Cement: { mrp: 420, price: 390, unit: "per bag" },
  "TMT Bars": { mrp: 65, price: 60, unit: "per kg" },
  "TMT Rings": { mrp: 70, price: 64, unit: "per kg" },
  "Cover Blocks": { mrp: 12, price: 10, unit: "per piece" },
  "Binding Wire": { mrp: 95, price: 88, unit: "per kg" },
  Jalli: { mrp: 55, price: 48, unit: "per cft" },
  "M-Sand": { mrp: 52, price: 45, unit: "per cft" },
  "P-Sand": { mrp: 58, price: 50, unit: "per cft" },
  Bricks: { mrp: 9500, price: 8800, unit: "per 1000" },
  "Cement Bricks": { mrp: 18, price: 15, unit: "per piece" },
  "Solid Blocks": { mrp: 28, price: 24, unit: "per piece" },
  "Cement Bricks / Solid Blocks": { mrp: 28, price: 24, unit: "per piece" },
  Paints: { mrp: 420, price: 380, unit: "per litre" },
  Asian: { mrp: 420, price: 380, unit: "per litre" },
  Berger: { mrp: 410, price: 370, unit: "per litre" },
  Indicus: { mrp: 400, price: 360, unit: "per litre" },
  Waterproofing: { mrp: 280, price: 250, unit: "per kg" },
  Doors: { mrp: 12500, price: 10999, unit: "per piece" },
  Hardware: { mrp: 450, price: 399, unit: "per set" },
  "Bitu Pro": { mrp: 320, price: 285, unit: "per litre" },
  "Waterproofing Compound": { mrp: 95, price: 85, unit: "per kg" },
  "Weather Pro": { mrp: 310, price: 275, unit: "per litre" },
  "Seal & Dry": { mrp: 340, price: 299, unit: "per litre" },
  "Seal & Dry 5 Plus": { mrp: 360, price: 320, unit: "per litre" },
  "Seal & Dry Hi-Flex": { mrp: 2200, price: 1950, unit: "per set" },
  "Tile Fixo": { mrp: 520, price: 480, unit: "per bag" },
  "Tile Flex": { mrp: 480, price: 440, unit: "per bag" },
  "GECO Joint Filler": { mrp: 95, price: 85, unit: "per kg" },
  "Epoxy Grout": { mrp: 650, price: 599, unit: "per kg" },
  Windows: { mrp: 9800, price: 8999, unit: "per piece" },
  Gates: { mrp: 18500, price: 16999, unit: "per piece" },
};

export function discountPct(mrp, price) {
  if (mrp == null || price == null || mrp <= 0 || price >= mrp) return null;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatInr(n) {
  if (n == null || Number.isNaN(n)) return null;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

/** Seed / fallback rate for a catalogue title. */
export function defaultProductRate(title) {
  const rate = productRates[title];
  if (!rate) return null;
  return {
    mrp: rate.mrp ?? null,
    price: rate.price ?? null,
    unit: rate.unit || "",
  };
}

/** Resolve display rate: saved product fields win, then seed defaults. */
export function resolveProductRate(item, title = item?.title) {
  const fallback = defaultProductRate(title) || { mrp: null, price: null, unit: "" };
  const price = item?.price != null && item.price !== "" ? Number(item.price) : fallback.price;
  const mrp = item?.mrp != null && item.mrp !== "" ? Number(item.mrp) : fallback.mrp;
  const unit = (item?.unit && String(item.unit).trim()) || fallback.unit || "";
  return {
    mrp: Number.isFinite(mrp) ? mrp : null,
    price: Number.isFinite(price) ? price : null,
    unit,
  };
}

/** Cement grade rate: per-brand override map, then cementRates seed. */
export function resolveCementRate(brand, brandRates) {
  const saved = brandRates && typeof brandRates === "object" ? brandRates[brand] : null;
  const seed = cementRates[brand] || { mrp: null, price: null, unit: "per bag" };
  const price = saved?.price != null ? Number(saved.price) : seed.price;
  const mrp = saved?.mrp != null ? Number(saved.mrp) : seed.mrp;
  const unit = (saved?.unit && String(saved.unit).trim()) || seed.unit || "per bag";
  return {
    mrp: Number.isFinite(mrp) ? mrp : null,
    price: Number.isFinite(price) ? price : null,
    unit,
  };
}
