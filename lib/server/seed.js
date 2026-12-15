import { query } from "./db";
import { events } from "@/data/events";
import { jobs } from "@/data/careers";
import { seedEnquiryMaterials } from "@/data/enquiry-materials";
import { DEFAULT_PRODUCT_CATEGORIES } from "@/data/product-categories";
import { products } from "@/lib/data";

/**
 * The published content in data/*.js, mirrored into PostgreSQL.
 *
 * The files stay the starting point, so when the frontend adds a product, swaps a
 * photo or fixes a description, the database follows on the next deploy:
 *   - a record that is new in the files is inserted;
 *   - a record nobody has touched in the yard desk is refreshed from the files;
 *   - a record edited in the yard desk (data.managed = true) is never overwritten;
 *   - a record deleted in the yard desk is remembered and not brought back;
 *   - an untouched record that was removed from the files is removed here too.
 */
const slug = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const SEEDS = {
  events: () => events,
  jobs: () => jobs,
  // Ids come from the title, not the list position, so adding a product in the
  // middle of the list can never re-point an id the yard desk already edited.
  products: () => products.map((item) => ({ ...item, id: item.id || `prod-${slug(item.title)}` })),
  enquiry_materials: () => seedEnquiryMaterials,
  // The photo cards in the home-page "What we do" strip, in their published order.
  home_slides: () =>
    products.map((item, index) => ({
      id: `slide-${slug(item.title)}`,
      title: item.title,
      icon: item.icon || "hardware",
      img: item.img || "",
      order: index + 1,
    })),
};

export const SEED_IDS = (table) => new Set(SEEDS[table]().map((row) => row.id));

export const CATEGORIES_KEY = "product-categories";

const tombstoneKey = (table) => `deleted:${table}`;

export async function readTombstones(table) {
  const { rows } = await query("select value from meta where key = $1", [tombstoneKey(table)]);
  try {
    return rows[0] ? JSON.parse(rows[0].value) : [];
  } catch {
    return [];
  }
}

/** Remember that the yard desk deleted a published record, so the sync does not restore it. */
export async function addTombstone(table, id) {
  if (!SEED_IDS(table).has(id)) return;
  const current = await readTombstones(table);
  if (current.includes(id)) return;
  await query(
    "insert into meta (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [tombstoneKey(table), JSON.stringify([...current, id])]
  );
}

function stable(value) {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v
  );
}

async function syncTable(table, rows) {
  const [{ rows: existing }, deleted] = await Promise.all([
    query(`select id, slug, position, data from ${table}`),
    readTombstones(table),
  ]);
  const byId = new Map(existing.map((row) => [row.id, row]));
  const removed = new Set(deleted);
  const wanted = new Set(rows.map((row) => row.id));

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (removed.has(row.id)) continue;
    const current = byId.get(row.id);
    if (!current) {
      await query(
        `insert into ${table} (id, slug, position, data) values ($1, $2, $3, $4)
         on conflict (id) do nothing`,
        [row.id, row.slug || null, index, JSON.stringify(row)]
      );
      continue;
    }
    if (current.data.managed) continue;
    // Keep a display order set by "Save order" in the desk; everything else follows the files.
    const next = current.data.order != null ? { ...row, order: current.data.order } : row;
    if (stable(next) !== stable(current.data) || current.position !== index || (row.slug || null) !== current.slug) {
      await query(`update ${table} set data = $2, slug = $3, position = $4, updated_at = now() where id = $1`, [
        row.id,
        JSON.stringify(next),
        row.slug || null,
        index,
      ]);
    }
  }

  const stale = existing.filter((row) => !row.data.managed && !wanted.has(row.id)).map((row) => row.id);
  if (stale.length) await query(`delete from ${table} where id = any($1::text[])`, [stale]);
}

export async function seedAll() {
  for (const [table, load] of Object.entries(SEEDS)) {
    await syncTable(table, load());
  }
  // Filter pills on /products: written once, then owned by the yard desk.
  await query("insert into meta (key, value) values ($1, $2) on conflict do nothing", [
    CATEGORIES_KEY,
    JSON.stringify(DEFAULT_PRODUCT_CATEGORIES.map((item, index) => ({ ...item, order: index + 1 }))),
  ]);
}
