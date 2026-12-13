/**
 * Seed for contact enquiry materials.
 * Editable from /admin/products — stored in this browser until a backend exists.
 *
 * Schema:
 * {
 *   id: string,
 *   title: string,
 *   order: number,
 *   quantity: boolean,
 *   kind: "fields" | "tmt-bars" | "tmt-rings",
 *   selects: [{
 *     id: string,
 *     label: string,
 *     options: string[],
 *     packs?: Record<string, string[]>  // optional cascade pack sizes per option
 *   }]
 * }
 */

import {
  bituProPacks,
  cementBrands,
  hiFlexPacks,
  sealDry5PlusPacks,
  sealDryPacks,
  tileFlexVariants,
  weatherProPacks,
} from "@/data/catalog";

function mat(order, id, title, extras = {}) {
  return {
    id,
    title,
    order,
    quantity: extras.quantity !== false,
    kind: extras.kind || "fields",
    selects: extras.selects || [],
  };
}

function select(id, label, options, packs) {
  return packs ? { id, label, options, packs } : { id, label, options };
}

export const seedEnquiryMaterials = [
  mat(1, "enq-cement", "Cement", {
    selects: [select("brand", "Cement brand", [...cementBrands])],
  }),
  mat(2, "enq-tmt-bars", "TMT Bars", { kind: "tmt-bars" }),
  mat(3, "enq-tmt-rings", "TMT Rings", { kind: "tmt-rings" }),
  mat(4, "enq-cover-blocks", "Cover Blocks"),
  mat(5, "enq-binding-wire", "Binding Wire"),
  mat(6, "enq-jalli", "Jalli"),
  mat(7, "enq-msand", "M-Sand"),
  mat(8, "enq-psand", "P-Sand"),
  mat(9, "enq-bricks", "Bricks"),
  mat(10, "enq-cement-bricks", "Cement Bricks"),
  mat(11, "enq-solid-blocks", "Solid Blocks", {
    selects: [select("size", "Size", ["4 inch", "6 inch"])],
  }),
  mat(12, "enq-paint-asian", "Asian"),
  mat(13, "enq-paint-berger", "Berger"),
  mat(14, "enq-paint-indicus", "Indicus"),
  mat(15, "enq-waterproofing", "Waterproofing"),
  mat(16, "enq-bitu-pro", "Bitu Pro", {
    selects: [select("pack", "Pack size", [...bituProPacks])],
  }),
  mat(17, "enq-wp-compound", "Waterproofing Compound"),
  mat(18, "enq-weather-pro", "Weather Pro", {
    selects: [select("pack", "Pack size", [...weatherProPacks])],
  }),
  mat(19, "enq-seal-dry", "Seal & Dry", {
    selects: [select("pack", "Pack size", [...sealDryPacks])],
  }),
  mat(20, "enq-seal-dry-5plus", "Seal & Dry 5 Plus", {
    selects: [select("pack", "Pack size", [...sealDry5PlusPacks])],
  }),
  mat(21, "enq-hiflex", "Seal & Dry Hi-Flex", {
    selects: [select("pack", "Pack size", [...hiFlexPacks])],
  }),
  mat(22, "enq-tilefixo", "Tile Fixo"),
  mat(23, "enq-tile-flex", "Tile Flex", {
    selects: [select("variant", "Tile Flex variant", [...tileFlexVariants])],
  }),
  mat(24, "enq-tile-grout", "GECO Joint Filler", {
    selects: [
      select("color", "Color", ["White", "Brown", "Ivory", "Grey", "Blue", "Terracotta"]),
    ],
  }),
  mat(25, "enq-epoxy-grout", "Epoxy Grout", {
    selects: [
      select("color", "Color", ["White", "Blue", "Brown", "Grey", "Gold"]),
    ],
  }),
  mat(26, "enq-hardware", "Hardware"),
  mat(27, "enq-doors", "Doors"),
  mat(28, "enq-windows", "Windows"),
  mat(29, "enq-gates", "Gates"),
];
