/**
 * Drill-down tree for /products: Category → Brand → Product → Detail.
 * Weights/sizes pull from catalog.js where available.
 */

import {
  cementBrands,
  tmtBarOptions,
  tmtRingOptions,
} from "@/data/catalog";

export const browseCategories = [
  {
    id: "steel",
    label: "Steel & TMT",
    desc: "TMT rods, steel bars and accessories.",
    img: "/img/p-tmt.jpg",
  },
  {
    id: "cement",
    label: "Cement",
    desc: "All leading brands of cement.",
    img: "/img/p-cement.png",
  },
  {
    id: "sand",
    label: "Sand",
    desc: "River sand, M-sand and P-sand.",
    img: "/img/p-msand.png",
  },
  {
    id: "paints",
    label: "Paints",
    desc: "Interior & exterior paints.",
    img: "/img/p-paints.png",
  },
];

export const browseBrands = {
  steel: [
    {
      id: "tirumala",
      label: "Tirumala",
      logo: "/brands/tirumala.png",
      desc: "Reliable TMT for residential and commercial builds.",
      catalogBrand: "TIRUMALA TMT",
      ringBrand: "TIRUMALA",
    },
    {
      id: "tata",
      label: "TATA Tiscon",
      logo: "/brands/tata-tiscon.png",
      desc: "High-strength and reliable steel for safe construction.",
      catalogBrand: "TATA TMT",
      ringBrand: null,
    },
    {
      id: "agni",
      label: "AGNI Steels",
      logo: "/brands/agni.png",
      desc: "Trusted reinforcement steel for site work across the district.",
      catalogBrand: "AGNI TMT",
      ringBrand: null,
    },
    {
      id: "jsw",
      label: "JSW Steel",
      logo: null,
      desc: "Structural steel options — ask the yard for current stock.",
      catalogBrand: null,
      ringBrand: null,
      sizes: ["8", "10", "12", "16", "20", "25"],
    },
  ],
  cement: [
    {
      id: "ultratech",
      label: "UltraTech",
      logo: "/brands/ultratech.png",
      desc: "PPC, Super and OPC grades, bagged and ready to load.",
      grades: cementBrands.filter((b) => b.startsWith("Ultratech")),
    },
    {
      id: "dalmia",
      label: "Dalmia",
      logo: "/brands/dalmia.png",
      desc: "PPC, DSP and Weather 365 for site mixes that need to stay dry.",
      grades: cementBrands.filter((b) => b.startsWith("Dalmia")),
    },
    {
      id: "ramco",
      label: "Ramco",
      logo: "/brands/ramco-supergrade.png",
      desc: "Super Grade, Eco Plaster and Supercrete from an authorised channel.",
      grades: cementBrands.filter((b) => b.startsWith("Ramco")),
    },
  ],
  sand: [
    {
      id: "msand",
      label: "M-Sand",
      logo: null,
      desc: "Manufactured sand for high-compression concrete.",
      productId: "msand",
    },
    {
      id: "psand",
      label: "P-Sand",
      logo: null,
      desc: "Plastering sand, 0–2.36 mm, ready for mortar work.",
      productId: "psand",
    },
    {
      id: "jalli",
      label: "Jalli / Aggregate",
      logo: null,
      desc: "20 mm and 40 mm crushed aggregate for RCC work.",
      productId: "jalli",
    },
  ],
  paints: [
    {
      id: "asian",
      label: "Asian",
      logo: "/brands/asian-paints.png",
      desc: "Interior and exterior emulsions from Asian Paints.",
      productId: "paint-asian",
      img: "/img/p-paint-asian.jpg",
    },
    {
      id: "berger",
      label: "Berger",
      logo: "/brands/berger.png",
      desc: "Premium interior finishes from Berger.",
      productId: "paint-berger",
      img: "/img/p-paint-berger.png",
    },
    {
      id: "indicus",
      label: "Indicus",
      logo: "/brands/indicus.png",
      desc: "Exterior emulsions with anti-peel performance.",
      productId: "paint-indicus",
      img: "/img/p-paint-indicus.jpg",
    },
  ],
};

/** Products shown after a brand is chosen. */
export function productsFor(categoryId, brand) {
  if (!brand) return [];

  if (categoryId === "steel") {
    const items = [
      {
        id: "tmt-rods",
        label: "TMT Steel Rods",
        desc: `High-strength ${brand.label} reinforcement bars.`,
        img: "/img/p-tmt.jpg",
        kind: "tmt-rods",
        features: ["High Strength", "Superior Ductility", "Earthquake Resistant", "ISI Certified"],
      },
    ];
    if (brand.ringBrand && tmtRingOptions[brand.ringBrand]) {
      items.push({
        id: "tmt-rings",
        label: "TMT Rings",
        desc: "Pre-bent reinforcement rings for columns and beams.",
        img: "/img/p-rings.png",
        kind: "tmt-rings",
        features: ["Pre-bent", "Site-ready", "Column & beam sizes", "Consistent weight"],
      });
    }
    return items;
  }

  if (categoryId === "cement") {
    return (brand.grades || []).map((grade) => ({
      id: `cement-${grade}`,
      label: grade,
      desc: `${grade} — bagged cement, ready to load.`,
      img: ({
        "Ultratech PPC": "/img/p-cement-ultratech-ppc.png",
        "Ultratech Super": "/img/p-cement-ultratech-super.png",
        "Ultratech OPC": "/img/p-cement-ultratech-opc.png",
        "Dalmia PPC": "/img/p-cement-dalmia-ppc.jpg",
        "Dalmia DSP": "/img/p-cement-dalmia-dsp.jpg",
        "Dalmia Weather 365": "/img/p-cement-dalmia-weather365.jpg",
        "Ramco Super Grade": "/img/p-cement-ramco-supergrade.jpg",
        "Ramco Eco Plaster": "/img/p-cement-ramco-ecoplaster.png",
        "Ramco Supercrete": "/img/p-cement-ramco-supercrete.png",
      })[grade] || "/img/p-cement.png",
      kind: "cement",
      grade,
      features: ["Bagged stock", "Yard-ready", "GST billing", "Same-day load"],
    }));
  }

  if (categoryId === "sand") {
    const map = {
      msand: {
        id: "msand",
        label: "M-Sand",
        desc: "Manufactured sand for high-compression-strength concrete.",
        img: "/img/p-msand.png",
        kind: "generic",
        unit: "unit",
        features: ["Washed & screened", "Consistent grade", "Low silt", "Bulk loads"],
      },
      psand: {
        id: "psand",
        label: "P-Sand",
        desc: "Plastering sand with controlled 0–2.36 mm granule size.",
        img: "/img/p-psand.png",
        kind: "generic",
        unit: "unit",
        features: ["Smooth finish", "Ready to use", "Mortar ready", "Bulk loads"],
      },
      jalli: {
        id: "jalli",
        label: "Jalli",
        desc: "Crushed aggregate for concrete and RCC work.",
        img: "/img/p-jalli.webp",
        kind: "generic",
        unit: "unit",
        options: ["20 mm", "40 mm"],
        features: ["Clean angular stone", "20 mm & 40 mm", "RCC ready", "Bulk loads"],
      },
    };
    return brand.productId && map[brand.productId] ? [map[brand.productId]] : [];
  }

  if (categoryId === "paints") {
    return [
      {
        id: brand.productId || "paints",
        label: brand.label,
        desc: brand.desc || `Interior and exterior paints from ${brand.label}.`,
        img: brand.img || "/img/p-paints.png",
        kind: "generic",
        unit: "litre",
        features: ["Interior & exterior", "Tinting available", "Authorised stock", "Yard pickup"],
      },
    ];
  }

  return [];
}

export function rodSizesFor(brand) {
  if (!brand) return [];
  if (brand.catalogBrand && tmtBarOptions[brand.catalogBrand]) {
    return Object.keys(tmtBarOptions[brand.catalogBrand]);
  }
  return brand.sizes || ["8", "10", "12", "16", "20", "25"];
}

export function rodWeight(brand, sizeMm) {
  if (!brand?.catalogBrand) return null;
  return tmtBarOptions[brand.catalogBrand]?.[sizeMm]?.weight ?? null;
}

export function ringBarSizes(brand) {
  if (!brand?.ringBrand) return [];
  return Object.keys(tmtRingOptions[brand.ringBrand] || {});
}

export function ringSizes(brand, barMm) {
  if (!brand?.ringBrand) return [];
  return Object.keys(tmtRingOptions[brand.ringBrand]?.[barMm] || {});
}

export function ringWeight(brand, barMm, size) {
  if (!brand?.ringBrand) return null;
  return tmtRingOptions[brand.ringBrand]?.[barMm]?.[size]?.weight ?? null;
}

export function categoryById(id) {
  return browseCategories.find((c) => c.id === id) || null;
}

export function brandById(categoryId, brandId) {
  return (browseBrands[categoryId] || []).find((b) => b.id === brandId) || null;
}
