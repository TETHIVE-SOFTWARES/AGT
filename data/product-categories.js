/**
 * Seed catalogue filter categories for /products.
 * Editable from the admin desk — saved in the database. These are the first-run values.
 */

export const DEFAULT_PRODUCT_CATEGORIES = [
  { id: "steel", label: "Steel & TMT" },
  { id: "cement", label: "Cement" },
  { id: "sand", label: "Jalli & Sand" },
  { id: "masonry", label: "Bricks & blocks" },
  { id: "waterproof", label: "Water Proofing Compounds" },
  { id: "tile", label: "Tile adhesives & grout" },
  { id: "product-categories", label: "Product categories" },
];

export function slugCategoryId(label) {
  const base = String(label || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || `category-${Date.now().toString(36)}`;
}

export function withAllFilter(categories) {
  return [{ id: "all", label: "All" }, ...(Array.isArray(categories) ? categories : [])];
}
