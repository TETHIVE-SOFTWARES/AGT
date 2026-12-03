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
  "Ramco PPC",
  "Ramco Crete",
  "Ramco Plaster",
];

/** Contact enquiry only — no catalogue image yet. */
export const tileFlexVariants = [
  "TileFlex VT Grey",
  "TileFlex VT White",
  "TileFlex NT Grey",
  "TileFlex NT White",
];

/**
 * Bitu Pro enquiry cascade — pick a line, then pack size.
 * Contact form only when the Bitu Pro chip is selected.
 */
export const bituProLines = {
  "Weather Pro": ["1L", "5L", "20L"],
  "Seal & Dry SBR": ["1L", "5L"],
  "Seal & Dry 5 plus": ["1L", "5L"],
};

export const bituProLineNames = Object.keys(bituProLines);

/** Seal & Dry Hi-Flex enquiry pack sizes. */
export const hiFlexPacks = ["12Kg", "24kg"];

/** @type {Record<string, { mrp: number | null, price: number | null, unit: string }>} */
export const cementRates = Object.fromEntries(
  cementBrands.map((brand) => [brand, { mrp: null, price: null, unit: "per bag" }])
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

/** brand → size mm → { mrp, price } — rates later */
export const tmtRates = Object.fromEntries(
  tmtBrands.map((brand) => [
    brand,
    Object.fromEntries(tmtSizesMm.map((mm) => [mm, { mrp: null, price: null }])),
  ])
);

export const tmtUnit = "per kg";

/**
 * TMT Rings — AGNI / TATA share the yard ring weight list (kg per piece).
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

function ringBrandMap() {
  return {
    "8": Object.fromEntries(
      Object.entries(ringWeights["8"]).map(([size, weight]) => [size, { weight }])
    ),
    "6": Object.fromEntries(
      Object.entries(ringWeights["6"]).map(([size, weight]) => [size, { weight }])
    ),
  };
}

export const tmtRingOptions = {
  TATA: ringBrandMap(),
  AGNI: ringBrandMap(),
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
export const productRates = {
  Cement: { mrp: null, price: null, unit: "per bag" },
  "TMT Bars": { mrp: null, price: null, unit: "per kg" },
  "TMT Rings": { mrp: null, price: null, unit: "per piece" },
  "Binding Wire": { mrp: null, price: null, unit: "per kg" },
  Jalli: { mrp: null, price: null, unit: "per unit" },
  "M-Sand": { mrp: null, price: null, unit: "per unit" },
  "P-Sand": { mrp: null, price: null, unit: "per unit" },
  Bricks: { mrp: null, price: null, unit: "per 1000" },
  "Cement Bricks / Solid Blocks": { mrp: null, price: null, unit: "per piece" },
  Paints: { mrp: null, price: null, unit: "per litre" },
  Waterproofing: { mrp: null, price: null, unit: "per kg" },
  Doors: { mrp: null, price: null, unit: "per piece" },
  Hardware: { mrp: null, price: null, unit: "ask" },
  "Bitu Pro": { mrp: null, price: null, unit: "per litre" },
  "Waterproofing Compound": { mrp: null, price: null, unit: "per kg" },
  "Weather Pro": { mrp: null, price: null, unit: "per litre" },
  "Seal & Dry": { mrp: null, price: null, unit: "per litre" },
  "Seal & Dry Hi-Flex": { mrp: null, price: null, unit: "per set" },
  Tilefixo: { mrp: null, price: null, unit: "per kg" },
  "Tile Grout": { mrp: null, price: null, unit: "per kg" },
  "Epoxy Grout": { mrp: null, price: null, unit: "per kg" },
  Windows: { mrp: null, price: null, unit: "per piece" },
  Gates: { mrp: null, price: null, unit: "per piece" },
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
