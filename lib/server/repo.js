import { query } from "./db";
import { CONTENT_TABLES, ensureSchema } from "./schema";
import { eventTime, withEventImages } from "@/data/events";
import { CATEGORIES_KEY, addTombstone } from "./seed";

/**
 * Server-side data access for every managed list. Route handlers and server
 * components both go through here — never import this from a client component.
 */

export const COLLECTIONS = {
  events: { table: "events", prefix: "evt", slugFrom: "title" },
  jobs: { table: "jobs", prefix: "job", slugFrom: "title" },
  products: { table: "products", prefix: "prod", slugFrom: null },
  "home-slides": { table: "home_slides", prefix: "slide", slugFrom: null },
  "enquiry-materials": { table: "enquiry_materials", prefix: "enq", slugFrom: null },
};

export function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "item";
}

function config(name) {
  const found = COLLECTIONS[name];
  if (!found) throw new Error(`Unknown collection: ${name}`);
  return found;
}

function shape(name, row) {
  const record = { ...row.data, id: row.id };
  if (row.slug) record.slug = row.slug;
  return name === "events" ? withEventImages(record) : record;
}

function sorted(name, list) {
  if (name === "events") return list.sort((a, b) => eventTime(b) - eventTime(a));
  if (name === "jobs") return list.sort((a, b) => String(b.postedAt).localeCompare(String(a.postedAt)));
  if (name === "products") {
    const ordered = list.sort((a, b) => String(a.n).localeCompare(String(b.n), undefined, { numeric: true }));
    // Display numbers stay sequential even after a delete.
    return ordered.map((item, index) => ({ ...item, n: String(index + 1).padStart(2, "0") }));
  }
  if (name === "home-slides") {
    const rank = (item, index) => (Number.isFinite(Number(item.order)) ? Number(item.order) : 1e6 + index);
    const ordered = list
      .map((item, index) => ({ item, key: rank(item, index) }))
      .sort((a, b) => a.key - b.key)
      .map((entry) => entry.item);
    return ordered.map((item, index) => ({ ...item, n: String(index + 1).padStart(2, "0") }));
  }
  return list;
}

export async function listRecords(name) {
  const { table } = config(name);
  await ensureSchema();
  const { rows } = await query(`select id, slug, data from ${table} order by position, created_at`);
  return sorted(name, rows.map((row) => shape(name, row)));
}

export async function getRecord(name, idOrSlug) {
  const { table } = config(name);
  await ensureSchema();
  const { rows } = await query(`select id, slug, data from ${table} where id = $1 or slug = $1 limit 1`, [idOrSlug]);
  return rows[0] ? shape(name, rows[0]) : null;
}

export async function getEventBySlug(slug) {
  return getRecord("events", slug);
}

async function uniqueSlug(table, base, selfId) {
  let slug = base;
  let n = 2;
  for (;;) {
    const { rowCount } = await query(`select 1 from ${table} where slug = $1 and id <> $2`, [slug, selfId || ""]);
    if (!rowCount) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

async function unfeatureOthers(name, keepId) {
  if (name !== "events") return;
  await query(
    `update events set data = jsonb_set(data, '{featured}', 'false') where id <> $1 and (data->>'featured') = 'true'`,
    [keepId]
  );
}

const UPLOAD_URL = /\/api\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;

function uploadIds(data) {
  return [...new Set([...JSON.stringify(data || {}).matchAll(UPLOAD_URL)].map((match) => match[1].toLowerCase()))];
}

/**
 * Delete uploaded photos that an edit or delete just stopped using, so Postgres storage
 * does not fill with orphans. A photo is kept while ANY record still references it
 * (a product and its contact-form item share one photo). Never blocks the caller.
 */
async function pruneUploads(ids) {
  if (!ids.length) return;
  try {
    const unused = CONTENT_TABLES.map((table) => `not exists (select 1 from ${table} where position(u.id::text in data::text) > 0)`).join(" and ");
    await query(`delete from uploads u where u.id = any($1::uuid[]) and ${unused}`, [ids]);
  } catch (error) {
    console.error("[uploads] cleanup failed:", error.message);
  }
}

export async function createRecord(name, input) {
  const { table, prefix, slugFrom } = config(name);
  await ensureSchema();
  const id = input.id || `${prefix}-${Date.now()}`;
  const data = { ...input, id, managed: true };
  let slug = null;
  if (slugFrom || input.slug) {
    slug = await uniqueSlug(table, slugify(input.slug || input[slugFrom]), id);
    data.slug = slug;
  }
  if (name === "products" && !data.n) {
    const { rows } = await query(`select coalesce(max((data->>'n')::int), 0) + 1 as next from products where (data->>'n') ~ '^[0-9]+$'`);
    data.n = String(rows[0].next).padStart(2, "0");
  }
  const { rows: pos } = await query(`select coalesce(max(position), -1) + 1 as next from ${table}`);
  // Newest events and jobs first; the sort in sorted() handles display order.
  await query(`insert into ${table} (id, slug, position, data) values ($1, $2, $3, $4)`, [
    id,
    slug,
    pos[0].next,
    JSON.stringify(data),
  ]);
  if (data.featured) await unfeatureOthers(name, id);
  return getRecord(name, id);
}

export async function updateRecord(name, id, patch) {
  const { table } = config(name);
  await ensureSchema();
  const current = await query(`select slug, data from ${table} where id = $1`, [id]);
  if (!current.rowCount) return null;
  const data = { ...current.rows[0].data, ...patch, id, managed: true };
  const slug = current.rows[0].slug;
  delete data.persisted;
  await query(`update ${table} set data = $2, updated_at = now() where id = $1`, [id, JSON.stringify(data)]);
  if (data.featured) await unfeatureOthers(name, id);
  void slug;
  // Photos this edit stopped using (replaced or removed) are no longer needed.
  const stillUsed = new Set(uploadIds(data));
  await pruneUploads(uploadIds(current.rows[0].data).filter((upload) => !stillUsed.has(upload)));
  return getRecord(name, id);
}

export async function deleteRecord(name, id) {
  const { table } = config(name);
  await ensureSchema();
  const { rows } = await query(`delete from ${table} where id = $1 returning data`, [id]);
  if (rows[0]) {
    // A published record stays deleted: the data/*.js sync must not bring it back.
    await addTombstone(table, id);
    await pruneUploads(uploadIds(rows[0].data));
  }
  return rows.length > 0;
}

/**
 * "Save order" in the desk. Writes data.order on products and contact-form items
 * without marking them as edited, so published content keeps following data/*.js.
 * items: [{ productId, enquiryId, order }]
 */
export async function setCatalogueOrder(items) {
  await ensureSchema();
  const rows = (Array.isArray(items) ? items : []).filter((item) => Number.isFinite(Number(item?.order)));
  for (const [table, key] of [["products", "productId"], ["enquiry_materials", "enquiryId"]]) {
    const picked = rows.filter((item) => typeof item[key] === "string" && item[key]);
    if (!picked.length) continue;
    await query(
      `update ${table} t
          set data = jsonb_set(t.data, '{order}', to_jsonb(v.o)), updated_at = now()
         from unnest($1::text[], $2::int[]) as v(id, o)
        where t.id = v.id`,
      [picked.map((item) => item[key]), picked.map((item) => Math.round(Number(item.order)))]
    );
  }
}

/* ---------- /products filter pills ---------- */

export async function getCategories() {
  await ensureSchema();
  const { rows } = await query("select value from meta where key = $1", [CATEGORIES_KEY]);
  try {
    const list = rows[0] ? JSON.parse(rows[0].value) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function saveCategories(input) {
  await ensureSchema();
  const seen = new Set();
  const list = [];
  for (const item of Array.isArray(input) ? input : []) {
    const label = String(item?.label || "").trim().slice(0, 60);
    const id = String(item?.id || "").trim().slice(0, 60);
    if (!label || !id || seen.has(id)) continue;
    seen.add(id);
    list.push({ id, label, order: list.length + 1 });
  }
  if (!list.length) return null;
  await query(
    "insert into meta (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [CATEGORIES_KEY, JSON.stringify(list)]
  );
  return list;
}

/* ---------- Card order: the exact sequence of cards in All and in each category ---------- */

const CARD_ORDER_KEY = "card-order";

/** { all: [cardId...], [categoryId]: [cardId...] } — a list is missing until the desk saves it. */
export async function getCardOrders() {
  await ensureSchema();
  const { rows } = await query("select value from meta where key = $1", [CARD_ORDER_KEY]);
  try {
    const parsed = rows[0] ? JSON.parse(rows[0].value) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveCardOrder(scope, keys) {
  const id = String(scope || "").trim().slice(0, 60);
  const list = [...new Set((Array.isArray(keys) ? keys : []).map((key) => String(key).slice(0, 160)))];
  if (!id) return null;
  const current = await getCardOrders();
  current[id] = list;
  await query(
    "insert into meta (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [CARD_ORDER_KEY, JSON.stringify(current)]
  );
  return current;
}
