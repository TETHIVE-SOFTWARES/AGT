/**
 * Turns admin catalogue rows (products + enquiry) into /products cards.
 * Special kinds expand into brand cards; everything else becomes a simple card.
 */

import { cementBrands, resolveProductRate } from "@/data/catalog";
import { barChartFor, ringChartFor } from "@/lib/tmt-chart";
import {
  DEFAULT_PRODUCT_CATEGORIES,
  withAllFilter,
} from "@/data/product-categories";

/** @deprecated Prefer getProductCategories() + withAllFilter — kept for static fallbacks. */
export const PRODUCT_FILTERS = withAllFilter(DEFAULT_PRODUCT_CATEGORIES);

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
  "Ramco Super Grade": "/brands/ramco-supergrade.png",
  "Ramco Eco Plaster": "/brands/ramco-supergrade.png",
  "Ramco Supercrete": "/brands/ramco-supergrade.png",
};

const CEMENT_IMGS = {
  "Ultratech PPC": "/img/p-cement-ultratech-ppc.png",
  "Ultratech Super": "/img/p-cement-ultratech-super.png",
  "Ultratech OPC": "/img/p-cement-ultratech-opc.png",
  "Dalmia PPC": "/img/p-cement-dalmia-ppc.jpg",
  "Dalmia DSP": "/img/p-cement-dalmia-dsp.jpg",
  "Dalmia Weather 365": "/img/p-cement-dalmia-weather365.jpg",
  "Ramco Super Grade": "/img/p-cement-ramco-supergrade.jpg",
  "Ramco Eco Plaster": "/img/p-cement-ramco-ecoplaster.png",
  "Ramco Supercrete": "/img/p-cement-ramco-supercrete.png",
};

/** Defaults when seed/admin row has no group or image yet. */
const TITLE_META = {
  "TMT Bars": { group: "steel", expand: "tmt-bars", img: "/img/p-tmt.jpg" },
  "TMT Rings": { group: "steel", expand: "tmt-rings", img: "/img/p-rings.png" },
  Cement: { group: "cement", expand: "cement", img: "/img/p-cement.png" },
  "Cover Blocks": { group: "steel", img: "/img/p-cover-blocks.jpg" },
  "Binding Wire": { group: "steel", img: "/img/p-wire.png" },
  "M-Sand": { group: "sand", img: "/img/p-msand.png" },
  "P-Sand": { group: "sand", img: "/img/p-psand.png" },
  Jalli: { group: "sand", img: "/img/p-jalli.webp" },
  Bricks: { group: "masonry", img: "/img/p-bricks.jpg" },
  "Cement Bricks": { group: "masonry", img: "/img/p-cement-bricks.png" },
  "Solid Blocks": { group: "masonry", img: "/img/p-solid-blocks.png" },
  Asian: { group: "product-categories", img: "/img/p-paint-asian.jpg" },
  Berger: { group: "product-categories", img: "/img/p-paint-berger.png" },
  Indicus: { group: "product-categories", img: "/img/p-paint-indicus.jpg" },
  Paints: { group: "product-categories", img: "/img/p-paints.png" },
  Waterproofing: { group: "waterproof", img: "/img/p-waterproof.png" },
  "Bitu Pro": { group: "waterproof", img: "/img/p-bitu.png" },
  "Waterproofing Compound": { group: "waterproof", img: "/img/p-compound.png" },
  "Weather Pro": { group: "waterproof", img: "/img/p-weather.png" },
  "Seal & Dry": { group: "waterproof", img: "/img/p-sealdry.png" },
  "Seal & Dry 5 Plus": { group: "waterproof", img: "/img/p-sealdry-5plus.jpg" },
  "Seal & Dry Hi-Flex": { group: "waterproof", img: "/img/p-hiflex.png" },
  "Tile Fixo": { group: "tile", expand: "tile-fixo", img: "/img/p-tilefixo.png" },
  "Tile Flex": { group: "tile", img: "/img/p-tile-flex.jpg" },
  "GECO Joint Filler": { group: "tile", img: "/img/p-geco-joint-filler.png" },
  "Epoxy Grout": { group: "tile", img: "/img/p-epoxygrout.jpg" },
  Hardware: { group: "product-categories", img: "/img/p-hardware.jpg" },
  Doors: { group: "product-categories", img: "/img/p-doors.jpg" },
  Windows: { group: "product-categories", img: "/img/p-window.jpg" },
  Gates: { group: "product-categories", img: "/img/p-gate.jpg" },
};

/**
 * The /products order from the desk's product list document. Cards are matched by
 * title; anything not listed (e.g. Tile Flex) follows the listed ones in its category.
 */
const DOC_ORDER = [
  "TATA TMT", "AGNI TMT", "TIRUMALA TMT", "TIRUMALA RINGS", "Binding Wire", "Cover Blocks",
  "Ultratech PPC", "Ultratech Super", "Ultratech OPC", "Dalmia PPC", "Dalmia DSP",
  "Dalmia Weather 365", "Ramco Super Grade", "Ramco Supercrete", "Ramco Eco Plaster",
  "Jalli", "M-Sand", "P-Sand",
  "Bricks", "Cement Bricks", "Solid Blocks",
  "Weather Pro", "Bitu Pro", "Seal & Dry", "Seal & Dry Hi-Flex", "Seal & Dry 5 Plus",
  "Tile Fixo - VT", "Tile Fixo - NT", "Epoxy Grout", "Roof Coat",
  "Asian", "Berger", "Indicus", "Windows", "Gates", "Doors", "Hardware",
];
const docKey = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const DOC_INDEX = new Map(DOC_ORDER.map((t, i) => [docKey(t), i]));

function ringImg(brand, fallback) {
  if (brand === "TATA") return "/img/p-rings-tata.jpg";
  if (brand === "AGNI") return "/img/p-rings-agni.jpg";
  return fallback || "/img/p-rings.png";
}

function firstSelectOptions(item) {
  const field = (item.selects || [])[0];
  if (!field?.options?.length) return { options: [], optionLabel: "Option", optionPrices: null };
  return {
    options: [...field.options],
    optionPrices: field.prices && Object.keys(field.prices).length ? { ...field.prices } : null,
    optionLabel: field.label || "Option",
  };
}

function cementBrandList(item) {
  return applyBrandOrder(expandBaseBrands(item), item.brandOrder);
}

/** When brandOrder is set, it is the full list to show (order + membership). */
function applyBrandOrder(base, brandOrder) {
  if (!Array.isArray(brandOrder)) return base;
  const seen = new Set();
  const ordered = [];
  for (const name of brandOrder) {
    if (!base.includes(name) || seen.has(name)) continue;
    seen.add(name);
    ordered.push(name);
  }
  return ordered;
}

/** A logo saved on the desk wins (an empty one hides the badge); otherwise the built-in brand logo. */
function brandLogo(item, brand) {
  const saved = item.brandLogos?.[brand];
  if (typeof saved === "string") return saved || null;
  return BRAND_LOGOS[brand] || null;
}

function expandBaseBrands(item) {
  const expand = expandKindForItem(item);
  if (expand === "cement") {
    const brandField = (item.selects || []).find(
      (field) => field.id === "brand" || /brand/i.test(field.label || "")
    );
    return brandField?.options?.length ? [...brandField.options] : [...cementBrands];
  }
  if (expand === "tmt-bars") return Object.keys(barChartFor(item));
  if (expand === "tmt-rings") return Object.keys(ringChartFor(item));
  return [];
}

/** Expand kind for a catalogue row, if it splits into brand cards. */
export function expandKindForItem(item) {
  if (item?.kind === "tmt-bars" || item?.kind === "tmt-rings") return item.kind;
  return TITLE_META[item?.title]?.expand || null;
}

/** Child brand labels shown under an expanded catalogue item (cement / TMT). */
export function expandChildrenForItem(item) {
  return applyBrandOrder(expandBaseBrands(item), item.brandOrder);
}

/** Display bits for an expand child row in admin / catalogue. */
export function expandChildMeta(item, brand) {
  const expand = expandKindForItem(item);
  const title =
    expand === "tmt-rings" ? `${brand} Rings` : brand;
  const img =
    item.brandImgs?.[brand]
      ? item.brandImgs[brand]
      : expand === "cement"
      ? CEMENT_IMGS[brand] || item.img || "/img/p-cement.png"
      : expand === "tmt-rings"
        ? ringImg(brand, item.img)
        : item.img || "/img/p-tmt.jpg";
  return {
    title,
    img,
    logo: brandLogo(item, brand) || null,
  };
}

export function defaultGroupForTitle(title) {
  return TITLE_META[title]?.group || "product-categories";
}

function resolveGroup(item, categoryIds) {
  const ids = categoryIds || new Set(DEFAULT_PRODUCT_CATEGORIES.map((c) => c.id));
  if (item.group && ids.has(item.group)) return item.group;
  const fallback = defaultGroupForTitle(item.title);
  if (ids.has(fallback)) return fallback;
  return [...ids][0] || fallback;
}

/**
 * @param {Array} catalogue — rows from getCatalogueItems()
 * @param {Array<{id:string,label:string}>} [categories]
 * @returns {Array} cards for ProductsCatalog
 */
export function buildProductCards(catalogue, categories) {
  if (!Array.isArray(catalogue) || !catalogue.length) return [];

  const categoryIds = new Set(
    (Array.isArray(categories) && categories.length
      ? categories
      : DEFAULT_PRODUCT_CATEGORIES
    ).map((c) => c.id)
  );

  const sorted = [...catalogue].sort(
    (a, b) =>
      (a.order - b.order) ||
      String(a.n || "").localeCompare(String(b.n || ""), undefined, { numeric: true }) ||
      String(a.title).localeCompare(String(b.title))
  );

  const cards = [];

  for (const item of sorted) {
    const meta = TITLE_META[item.title] || {};
    const group = resolveGroup(item, categoryIds);
    const expand = item.kind === "tmt-bars" || item.kind === "tmt-rings"
      ? item.kind
      : meta.expand;
    const baseImg = item.img || meta.img || "";
    const baseDesc = item.desc || "";

    if (expand === "tmt-bars") {
      const barChart = barChartFor(item);
      for (const brand of applyBrandOrder(Object.keys(barChart), item.brandOrder)) {
        cards.push({
          id: `tmt-bar-${brand}`,
          group,
          kind: "tmt-bar",
          title: brand,
          brand,
          chart: barChart[brand],
          desc: baseDesc || "High-strength TMT rods.",
          img: item.brandImgs?.[brand] || baseImg || "/img/p-tmt.jpg",
          logo: brandLogo(item, brand),
          ratePerKg: item.ratePerKg ?? item.price ?? null,
          sourceId: item.id,
        });
      }
      continue;
    }

    if (expand === "tmt-rings") {
      const ringChart = ringChartFor(item);
      for (const brand of applyBrandOrder(Object.keys(ringChart), item.brandOrder)) {
        cards.push({
          id: `tmt-ring-${brand}`,
          group,
          kind: "tmt-ring",
          title: `${brand} Rings`,
          desc: baseDesc || "Pre-bent rings for columns and beams.",
          img: item.brandImgs?.[brand] || ringImg(brand, baseImg),
          logo: brandLogo(item, brand),
          ringKey: brand,
          ringChart: ringChart[brand],
          brand,
          unit: item.unit || "",
          ratePerKg: item.ratePerKg ?? item.price ?? null,
          sourceId: item.id,
        });
      }
      continue;
    }

    if (expand === "cement") {
      for (const brand of cementBrandList(item)) {
        cards.push({
          id: `cement-${brand}`,
          group,
          kind: "cement",
          title: brand,
          desc: baseDesc || "Bagged cement, ready to load.",
          img: item.brandImgs?.[brand] || CEMENT_IMGS[brand] || baseImg || "/img/p-cement.png",
          logo: brandLogo(item, brand),
          brand,
          brandRates: item.brandRates || null,
          sourceId: item.id,
        });
      }
      continue;
    }

    if (expand === "tile-fixo") {
      // Same lookup as every other product: saved rate first, then the built-in sample.
      const tileRate = resolveProductRate(item);
      for (const variant of ["VT", "NT"]) {
        cards.push({
          id: `tile-fixo-${variant}`,
          group,
          kind: "simple",
          title: `Tile Fixo - ${variant}`,
          desc: baseDesc,
          img: baseImg || meta.img,
          logo: item.logo || null,
          optionLabel: "Option",
          options: [],
          mrp: tileRate.mrp,
          price: tileRate.price,
          unit: tileRate.unit,
          sourceId: item.id,
        });
      }
      continue;
    }

    // Skip contact-only rows with no image and no known default (nothing to show).
    if (!baseImg && !meta.img) continue;

    const { options, optionLabel, optionPrices } = firstSelectOptions(item);
    cards.push({
      id: item.productId || item.enquiryId || item.id,
      group,
      kind: "simple",
      title: item.title,
      desc: baseDesc,
      img: baseImg || meta.img,
      logo: item.logo || null,
      optionLabel,
      options,
      optionPrices,
      mrp: item.mrp ?? null,
      price: item.price ?? null,
      unit: item.unit || "",
      sourceId: item.id,
    });
  }

  // Categories in their saved order; inside each, the document's order.
  const catRank = new Map(
    (Array.isArray(categories) && categories.length ? categories : DEFAULT_PRODUCT_CATEGORIES).map(
      (c, i) => [c.id, i]
    )
  );
  return cards
    .map((card, index) => ({ card, index }))
    .sort((a, b) => {
      const ca = catRank.get(a.card.group) ?? 999;
      const cb = catRank.get(b.card.group) ?? 999;
      if (ca !== cb) return ca - cb;
      const da = DOC_INDEX.get(docKey(a.card.title));
      const db = DOC_INDEX.get(docKey(b.card.title));
      const ra = da ?? 1000 + a.index;
      const rb = db ?? 1000 + b.index;
      return ra - rb;
    })
    .map((entry) => entry.card);
}

/**
 * Put cards in the order the desk saved for one list ("all" or a category id).
 * Cards missing from the saved list keep their default sequence, after the saved ones.
 */
export function sortCardsByOrder(cards, keys) {
  const list = Array.isArray(keys) ? keys : [];
  const place = new Map(list.map((key, index) => [key, index]));
  return cards
    .map((card, index) => ({ card, index }))
    .sort((a, b) => {
      const pa = place.has(a.card.id) ? place.get(a.card.id) : list.length + a.index;
      const pb = place.has(b.card.id) ? place.get(b.card.id) : list.length + b.index;
      return pa - pb;
    })
    .map((entry) => entry.card);
}
