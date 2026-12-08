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
  bituProLines,
  cementBrands,
  hiFlexPacks,
  tileFlexVariants,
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

const bituOptions = Object.keys(bituProLines);

export const seedEnquiryMaterials = [
  mat(1, "enq-cement", "Cement", {
    selects: [select("brand", "Cement brand", [...cementBrands])],
  }),
  mat(2, "enq-tmt-bars", "TMT Bars", { kind: "tmt-bars" }),
  mat(3, "enq-tmt-rings", "TMT Rings", { kind: "tmt-rings" }),
  mat(4, "enq-binding-wire", "Binding Wire"),
  mat(5, "enq-jalli", "Jalli"),
  mat(6, "enq-msand", "M-Sand"),
  mat(7, "enq-psand", "P-Sand"),
  mat(8, "enq-bricks", "Bricks"),
  mat(9, "enq-blocks", "Cement Bricks / Solid Blocks"),
  mat(10, "enq-paints", "Paints"),
  mat(11, "enq-waterproofing", "Waterproofing"),
  mat(12, "enq-bitu-pro", "Bitu Pro", {
    selects: [
      select("line", "Bitu Pro line", bituOptions, { ...bituProLines }),
    ],
  }),
  mat(13, "enq-wp-compound", "Waterproofing Compound"),
  mat(14, "enq-weather-pro", "Weather Pro"),
  mat(15, "enq-seal-dry", "Seal & Dry"),
  mat(16, "enq-hiflex", "Seal & Dry Hi-Flex", {
    selects: [select("pack", "Hi-Flex pack size", [...hiFlexPacks])],
  }),
  mat(17, "enq-tilefixo", "Tile Fixo"),
  mat(18, "enq-tile-flex", "Tile Flex", {
    selects: [select("variant", "Tile Flex variant", [...tileFlexVariants])],
  }),
  mat(19, "enq-tile-grout", "Tile Grout", {
    selects: [
      select("color", "Color", ["White", "Brown", "Ivory", "Grey", "Blue", "Terracotta"]),
    ],
  }),
  mat(20, "enq-epoxy-grout", "Epoxy Grout", {
    selects: [
      select("color", "Color", ["White", "Blue", "Brown", "Grey", "Gold"]),
    ],
  }),
  mat(21, "enq-doors", "Doors"),
  mat(22, "enq-windows", "Windows"),
  mat(23, "enq-gates", "Gates"),
  mat(24, "enq-hardware", "Hardware"),
];
