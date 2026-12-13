/**
 * Turns admin catalogue rows (products + enquiry) into /products cards.
 * Special kinds expand into brand cards; everything else becomes a simple card.
 */

import {
  cementBrands,
  tmtBrands,
  tmtRingBrands,
} from "@/data/catalog";

export const PRODUCT_FILTERS = [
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
  "Ramco Super Grade": "/brands/ramco-supergrade.png",
  "Ramco Eco Plaster": "/brands/ramco-supergrade.png",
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
};

/** Defaults when seed/admin row has no group or image yet. */
const TITLE_META = {
  "TMT Bars": { group: "steel", expand: "tmt-bars", img: "/img/p-tmt.jpg" },
  "TMT Rings": { group: "steel", expand: "tmt-rings", img: "/img/p-rings.png" },
  Cement: { group: "cement", expand: "cement", img: "/img/p-cement.png" },
  "Cover Blocks": { group: "masonry", img: "/img/p-cover-blocks.jpg" },
  "Binding Wire": { group: "steel", img: "/img/p-wire.png" },
  "M-Sand": { group: "sand", img: "/img/p-msand.png" },
  "P-Sand": { group: "sand", img: "/img/p-psand.png" },
  Jalli: { group: "sand", img: "/img/p-jalli.webp" },
  Bricks: { group: "masonry", img: "/img/p-bricks.jpg" },
  "Cement Bricks": { group: "masonry", img: "/img/p-cement-bricks.png" },
  "Solid Blocks": { group: "masonry", img: "/img/p-solid-blocks.png" },
  Asian: { group: "paints", img: "/img/p-paint-asian.jpg" },
  Berger: { group: "paints", img: "/img/p-paint-berger.png" },
  Indicus: { group: "paints", img: "/img/p-paint-indicus.jpg" },
  Paints: { group: "paints", img: "/img/p-paints.png" },
  Waterproofing: { group: "waterproof", img: "/img/p-waterproof.png" },
  "Bitu Pro": { group: "waterproof", img: "/img/p-bitu.png" },
  "Waterproofing Compound": { group: "waterproof", img: "/img/p-compound.png" },
  "Weather Pro": { group: "waterproof", img: "/img/p-weather.png" },
  "Seal & Dry": { group: "waterproof", img: "/img/p-sealdry.png" },
  "Seal & Dry 5 Plus": { group: "waterproof", img: "/img/p-sealdry-5plus.jpg" },
  "Seal & Dry Hi-Flex": { group: "waterproof", img: "/img/p-hiflex.png" },
  "Tile Fixo": { group: "tile", img: "/img/p-tilefixo.png" },
  "Tile Flex": { group: "tile", img: "/img/p-tile-flex.jpg" },
  "GECO Joint Filler": { group: "tile", img: "/img/p-geco-joint-filler.png" },
  "Epoxy Grout": { group: "tile", img: "/img/p-epoxygrout.jpg" },
  Hardware: { group: "joinery", img: "/img/p-hardware.jpg" },
  Doors: { group: "joinery", img: "/img/p-doors.jpg" },
  Windows: { group: "joinery", img: "/img/p-window.jpg" },
  Gates: { group: "joinery", img: "/img/p-gate.jpg" },
};

function ringImg(brand, fallback) {
  if (brand === "TATA") return "/img/p-rings-tata.jpg";
  if (brand === "AGNI") return "/img/p-rings-agni.jpg";
  return fallback || "/img/p-rings.png";
}

function firstSelectOptions(item) {
  const field = (item.selects || [])[0];
  if (!field?.options?.length) return { options: [], optionLabel: "Option" };
  return {
    options: [...field.options],
    optionLabel: field.label || "Option",
  };
}

function cementBrandList(item) {
  const brandField = (item.selects || []).find(
    (field) => field.id === "brand" || /brand/i.test(field.label || "")
  );
  if (brandField?.options?.length) return brandField.options;
  return [...cementBrands];
}

export function defaultGroupForTitle(title) {
  return TITLE_META[title]?.group || "joinery";
}

function resolveGroup(item) {
  if (item.group && PRODUCT_FILTERS.some((f) => f.id === item.group)) return item.group;
  return defaultGroupForTitle(item.title);
}

/**
 * @param {Array} catalogue — rows from getCatalogueItems()
 * @returns {Array} cards for ProductsCatalog
 */
export function buildProductCards(catalogue) {
  if (!Array.isArray(catalogue) || !catalogue.length) return [];

  const sorted = [...catalogue].sort(
    (a, b) =>
      (a.order - b.order) ||
      String(a.n || "").localeCompare(String(b.n || ""), undefined, { numeric: true }) ||
      String(a.title).localeCompare(String(b.title))
  );

  const cards = [];

  for (const item of sorted) {
    const meta = TITLE_META[item.title] || {};
    const group = resolveGroup(item);
    const expand = item.kind === "tmt-bars" || item.kind === "tmt-rings"
      ? item.kind
      : meta.expand;
    const baseImg = item.img || meta.img || "";
    const baseDesc = item.desc || "";

    if (expand === "tmt-bars") {
      for (const brand of tmtBrands) {
        cards.push({
          id: `tmt-bar-${brand}`,
          group,
          kind: "tmt-bar",
          title: brand,
          desc: baseDesc || "High-strength TMT rods.",
          img: baseImg || "/img/p-tmt.jpg",
          logo: BRAND_LOGOS[brand],
          sourceId: item.id,
        });
      }
      continue;
    }

    if (expand === "tmt-rings") {
      for (const brand of tmtRingBrands) {
        cards.push({
          id: `tmt-ring-${brand}`,
          group,
          kind: "tmt-ring",
          title: `${brand} Rings`,
          desc: baseDesc || "Pre-bent rings for columns and beams.",
          img: ringImg(brand, baseImg),
          logo: BRAND_LOGOS[brand],
          ringKey: brand,
          sourceId: item.id,
        });
      }
      continue;
    }

    if (expand === "cement") {
      for (const brand of cementBrandList(item)) {
        cards.push({
          id: `cement-${brand}`,
          group: "cement",
          kind: "cement",
          title: brand,
          desc: baseDesc || "Bagged cement, ready to load.",
          img: CEMENT_IMGS[brand] || baseImg || "/img/p-cement.png",
          logo: BRAND_LOGOS[brand],
          brand,
          sourceId: item.id,
        });
      }
      continue;
    }

    // Skip contact-only rows with no image and no known default (nothing to show).
    if (!baseImg && !meta.img) continue;

    const { options, optionLabel } = firstSelectOptions(item);
    cards.push({
      id: item.productId || item.enquiryId || item.id,
      group,
      kind: "simple",
      title: item.title,
      desc: baseDesc,
      img: baseImg || meta.img,
      optionLabel,
      options,
      sourceId: item.id,
    });
  }

  return cards;
}
