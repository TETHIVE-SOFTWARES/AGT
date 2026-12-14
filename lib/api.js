import { events as seedEvents, eventTime, withEventImages } from "@/data/events";
import { seedEnquiryMaterials } from "@/data/enquiry-materials";
import { DEFAULT_PRODUCT_CATEGORIES, slugCategoryId } from "@/data/product-categories";
import { company, products as seedProductsRaw } from "@/lib/data";
import { jobs as seedJobs } from "@/data/careers";

const seedProducts = seedProductsRaw.map((item) => ({
  ...item,
  id: item.id || `prod-${String(item.n).padStart(2, "0")}`,
}));

/**
 * All public and admin data access goes through this file.
 * Each function reads NEXT_PUBLIC_API_URL so the backend can be dropped in
 * without touching the pages.
 *
 * Until those endpoints exist, reads and writes use the seed data in data/*.js.
 * Edits are stored in this browser: localStorage when the payload fits, and
 * IndexedDB when photos would blow the localStorage quota. A failed write
 * returns persisted: false so the yard desk does not claim a save that a
 * refresh will lose.
 *
 * Stored lists are merged with the seed. A seed record is omitted only after
 * an explicit delete, so an older saved list cannot hide a record added later.
 */

const EVENTS_KEY = "agt.events.v1";
const JOBS_KEY = "agt.jobs.v1";
const PRODUCTS_KEY = "agt.products.v9";
const ENQUIRY_MATERIALS_KEY = "agt.enquiry-materials.v4";
const PRODUCT_CATEGORIES_KEY = "agt.product-categories.v1";
const ENQUIRIES_KEY = "agt.enquiries.v1";
const APPLICATIONS_KEY = "agt.applications.v1";
const DELETED_EVENTS = "agt.events.deleted.v1";
const DELETED_JOBS = "agt.jobs.deleted.v1";
const DELETED_PRODUCTS = "agt.products.deleted.v1";
const DELETED_ENQUIRY_MATERIALS = "agt.enquiry-materials.deleted.v1";
const SLUG_COOKIE = "agt_slugs";
const IDB_NAME = "agt-yard";
const IDB_STORE = "records";
const SUBMIT_CAP = 100;

const memory = {
  events: null,
  jobs: null,
  products: null,
  enquiryMaterials: null,
  productCategories: null,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function apiUrl(path) {
  const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  return `${base}${path}`;
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(IDB_STORE)) {
        request.result.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function idbGet(key) {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const request = tx.objectStore(IDB_STORE).get(key);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => resolve(null);
      }),
    () => null
  );
}

function idbSet(key, value) {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      }),
    () => false
  );
}

function localGet(key) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function localSet(key, value) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function unwrap(value) {
  if (Array.isArray(value)) return { savedAt: 0, items: value };
  if (value && Array.isArray(value.items) && typeof value.savedAt === "number") return value;
  return null;
}

async function readStored(key) {
  const idb = unwrap(await idbGet(key));
  const local = unwrap(localGet(key));
  if (idb && local) return idb.savedAt >= local.savedAt ? idb.items : local.items;
  if (idb) return idb.items;
  if (local) return local.items;
  return null;
}

function isUpload(src) {
  return typeof src === "string" && (src.startsWith("data:") || src.startsWith("blob:"));
}

/**
 * Seed rows stay visible unless this browser has deleted that id.
 * For events, published copy (title, description, products) comes from the seed.
 * A stored photo upload is kept.
 */
function mergeRecords(stored, seed, deleted, refreshFromSeed) {
  const removed = new Set(Array.isArray(deleted) ? deleted : []);
  const base = clone(seed).filter((item) => item && !removed.has(item.id));
  if (!Array.isArray(stored)) return base;
  const seedById = new Map(base.map((item) => [item.id, item]));
  const seen = new Set();
  const merged = [];
  for (const item of stored) {
    if (!item || !item.id || removed.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    const fresh = refreshFromSeed ? seedById.get(item.id) : null;
    if (!fresh || item.managed) {
      merged.push(item);
      continue;
    }
    const uploads = [item.coverImage, ...(item.gallery || [])].filter(isUpload);
    merged.push(
      uploads.length
        ? { ...fresh, coverImage: uploads[0], gallery: [...new Set(uploads)] }
        : fresh
    );
  }
  for (const item of base) {
    if (!seen.has(item.id)) merged.push(item);
  }
  return merged;
}

async function loadList(key, seed, memKey, deletedKey, refreshFromSeed) {
  if (memory[memKey]) return clone(memory[memKey]);
  if (typeof window === "undefined") return clone(seed);
  const [stored, deleted] = await Promise.all([readStored(key), readStored(deletedKey)]);
  const merged = mergeRecords(stored, seed, deleted, refreshFromSeed);
  memory[memKey] = clone(merged);
  return clone(merged);
}

async function persist(key, items) {
  const stamped = { savedAt: Date.now(), items };
  const inIdb = await idbSet(key, stamped);
  const inLocal = localSet(key, stamped);
  return inIdb || inLocal;
}

function rememberSlugs(list) {
  if (typeof document === "undefined") return;
  const published = new Set(seedEvents.map((event) => event.slug));
  const extra = list.map((event) => event.slug).filter((slug) => slug && !published.has(slug));
  document.cookie = `${SLUG_COOKIE}=${encodeURIComponent(extra.join("|"))}; path=/; max-age=31536000; SameSite=Lax`;
}

async function writeEvents(list, deleted) {
  memory.events = clone(list);
  const listOk = await persist(EVENTS_KEY, list);
  const deletedOk = deleted ? await persist(DELETED_EVENTS, deleted) : true;
  if (listOk) rememberSlugs(list);
  return listOk && deletedOk;
}

async function writeJobs(list, deleted) {
  memory.jobs = clone(list);
  const listOk = await persist(JOBS_KEY, list);
  const deletedOk = deleted ? await persist(DELETED_JOBS, deleted) : true;
  return listOk && deletedOk;
}

async function writeProducts(list, deleted) {
  memory.products = clone(list);
  const listOk = await persist(PRODUCTS_KEY, list);
  const deletedOk = deleted ? await persist(DELETED_PRODUCTS, deleted) : true;
  return listOk && deletedOk;
}

async function writeEnquiryMaterials(list, deleted) {
  memory.enquiryMaterials = clone(list);
  const listOk = await persist(ENQUIRY_MATERIALS_KEY, list);
  const deletedOk = deleted ? await persist(DELETED_ENQUIRY_MATERIALS, deleted) : true;
  return listOk && deletedOk;
}

function normalizeEnquiryMaterial(item, orderFallback = 1) {
  const selects = Array.isArray(item.selects)
    ? item.selects
        .map((field, index) => {
          const options = Array.isArray(field?.options)
            ? field.options.map((opt) => String(opt).trim()).filter(Boolean)
            : String(field?.optionsText || "")
                .split("\n")
                .map((opt) => opt.trim())
                .filter(Boolean);
          if (!options.length) return null;
          const next = {
            id: field.id || `select-${index + 1}`,
            label: String(field.label || "Option").trim() || "Option",
            options,
          };
          if (field.packs && typeof field.packs === "object") {
            const packs = {};
            for (const [key, values] of Object.entries(field.packs)) {
              const list = Array.isArray(values)
                ? values.map((v) => String(v).trim()).filter(Boolean)
                : String(values || "")
                    .split("\n")
                    .map((v) => v.trim())
                    .filter(Boolean);
              if (list.length) packs[key] = list;
            }
            if (Object.keys(packs).length) next.packs = packs;
          }
          return next;
        })
        .filter(Boolean)
    : [];

  const kind = ["tmt-bars", "tmt-rings"].includes(item.kind) ? item.kind : "fields";

  return {
    id: item.id,
    title: String(item.title || "").trim(),
    order: Number.isFinite(Number(item.order)) ? Number(item.order) : orderFallback,
    quantity: item.quantity !== false,
    kind,
    selects: kind === "fields" ? selects : [],
    managed: Boolean(item.managed),
  };
}

function nextProductNumber(list) {
  const used = list.map((item) => Number.parseInt(String(item.n), 10)).filter((n) => !Number.isNaN(n));
  const max = used.length ? Math.max(...used) : 0;
  return String(max + 1).padStart(2, "0");
}

export function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "item";
}

/**
 * Newest first. A featured flag does not change this order.
 * Pass { order: "oldest" } for the homepage Record, which keeps its original sequence.
 *
 * TODO: replace with backend API call — GET /events
 * TODO: backend will return uploaded image URLs in the same { src, alt }[] shape.
 */
export async function getEvents(options = {}) {
  const url = apiUrl("/events");
  void url;
  const list = (await loadList(EVENTS_KEY, seedEvents, "events", DELETED_EVENTS, true)).map(withEventImages);
  list.sort((a, b) => eventTime(b) - eventTime(a));
  if (options.order === "oldest") list.reverse();
  return list;
}

export async function getEventBySlug(slug) {
  const url = apiUrl(`/events/${slug}`);
  // TODO: replace with backend API call — GET url
  // TODO: backend will return uploaded image URLs in the same { src, alt }[] shape.
  void url;
  const list = await getEvents();
  return list.find((event) => event.slug === slug) || null;
}

/** Prefill used by the homepage enquiry and the contact page. Open this in the click, not after a promise. */
export function enquiryWhatsAppUrl(enquiry = {}) {
  const text = [
    "Enquiry from the website",
    "",
    `Name: ${enquiry.name || "—"}`,
    `Phone: ${enquiry.phone || "—"}`,
    `Email: ${enquiry.email || "—"}`,
    `Looking for: ${
      enquiry.service ||
      (Array.isArray(enquiry.products) && enquiry.products.length ? enquiry.products.join(", ") : null) ||
      enquiry.enquiryType ||
      "—"
    }`,
    enquiry.stage ? `Stage: ${enquiry.stage}` : null,
    enquiry.town ? `Delivery town: ${enquiry.town}` : null,
    enquiry.preferred ? `Preferred contact: ${enquiry.preferred}` : null,
    "",
    enquiry.message || "",
  ]
    .filter((line) => line !== null)
    .join("\n");
  return `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(text)}`;
}

export async function createEvent(event) {
  const url = apiUrl("/events");
  // TODO: replace with backend API call — POST url
  // Body: EventRecord without id. Response: EventRecord
  void url;
  const list = await loadList(EVENTS_KEY, seedEvents, "events", DELETED_EVENTS);
  const id = `evt-${Date.now()}`;
  let slug = slugify(event.slug || event.title);
  if (list.some((item) => item.slug === slug)) slug = `${slug}-${id.slice(-4)}`;
  const next = {
    id,
    slug,
    title: event.title,
    date: event.date,
    summary: event.summary,
    description: event.description,
    products: event.products || [],
    coverImage: event.coverImage || "",
    gallery: event.gallery || [],
    featured: Boolean(event.featured),
    managed: true,
  };
  const stored = next.featured
    ? [next, ...list.map((item) => ({ ...item, featured: false }))]
    : [next, ...list];
  const persisted = await writeEvents(stored);
  return { ...next, persisted };
}

export async function updateEvent(id, patch) {
  const url = apiUrl(`/events/${id}`);
  // TODO: replace with backend API call — PATCH url
  // Body: Partial<EventRecord>. Response: EventRecord
  void url;
  const list = await loadList(EVENTS_KEY, seedEvents, "events", DELETED_EVENTS);
  let stored = list.map((event) => (event.id === id ? { ...event, ...patch, id, managed: true } : event));
  if (patch.featured) {
    stored = stored.map((event) => ({ ...event, featured: event.id === id }));
  }
  const persisted = await writeEvents(stored);
  const saved = stored.find((event) => event.id === id) || null;
  return saved ? { ...saved, persisted } : null;
}

export async function deleteEvent(id) {
  const url = apiUrl(`/events/${id}`);
  // TODO: replace with backend API call — DELETE url
  // Response: { ok: true }
  void url;
  const list = await loadList(EVENTS_KEY, seedEvents, "events", DELETED_EVENTS);
  const deleted = (await readStored(DELETED_EVENTS)) || [];
  const nextDeleted = deleted.includes(id) ? deleted : [...deleted, id];
  const persisted = await writeEvents(
    list.filter((event) => event.id !== id),
    nextDeleted
  );
  return { ok: persisted };
}

/**
 * @param {File} file
 * @returns {Promise<{ url: string }>}
 */
export function uploadImage(file) {
  const url = apiUrl("/uploads");
  // TODO: replace with backend API call — POST url
  // Body: multipart/form-data, field name "file"
  // Response: { url: string }  (a public path the site can render)
  void url;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ url: String(reader.result || "") });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function getJobs() {
  const url = apiUrl("/jobs");
  // TODO: replace with backend API call — GET url
  // Response: JobRecord[]
  void url;
  const list = await loadList(JOBS_KEY, seedJobs, "jobs", DELETED_JOBS);
  return list.sort((a, b) => String(b.postedAt).localeCompare(String(a.postedAt)));
}

export async function createJob(job) {
  const url = apiUrl("/jobs");
  // TODO: replace with backend API call — POST url
  // Body: JobRecord without id. Response: JobRecord
  void url;
  const list = await loadList(JOBS_KEY, seedJobs, "jobs", DELETED_JOBS);
  const next = {
    id: `job-${Date.now()}`,
    title: job.title,
    department: job.department || "",
    location: job.location || "",
    type: job.type || "Full-time",
    description: job.description || "",
    responsibilities: job.responsibilities || [],
    requirements: job.requirements || [],
    postedAt: job.postedAt || new Date().toISOString().slice(0, 10),
    isOpen: job.isOpen !== false,
    poster: job.poster || job.image || "",
  };
  if (next.poster) next.image = next.poster;
  const persisted = await writeJobs([next, ...list]);
  return { ...next, persisted };
}

export async function updateJob(id, patch) {
  const url = apiUrl(`/jobs/${id}`);
  // TODO: replace with backend API call — PATCH url
  // Body: Partial<JobRecord>. Response: JobRecord
  void url;
  const current = await loadList(JOBS_KEY, seedJobs, "jobs", DELETED_JOBS);
  const list = current.map((job) => {
    if (job.id !== id) return job;
    const next = { ...job, ...patch, id };
    if ("poster" in patch || "image" in patch) {
      const picture = patch.poster || patch.image || "";
      next.poster = picture;
      next.image = picture;
    }
    if (!next.image) delete next.image;
    return next;
  });
  const persisted = await writeJobs(list);
  const saved = list.find((job) => job.id === id) || null;
  return saved ? { ...saved, persisted } : null;
}

export async function deleteJob(id) {
  const url = apiUrl(`/jobs/${id}`);
  // TODO: replace with backend API call — DELETE url
  // Response: { ok: true }
  void url;
  const list = await loadList(JOBS_KEY, seedJobs, "jobs", DELETED_JOBS);
  const deleted = (await readStored(DELETED_JOBS)) || [];
  const nextDeleted = deleted.includes(id) ? deleted : [...deleted, id];
  const persisted = await writeJobs(
    list.filter((job) => job.id !== id),
    nextDeleted
  );
  return { ok: persisted };
}

export async function getProducts() {
  const url = apiUrl("/products");
  // TODO: replace with backend API call — GET url
  void url;
  const list = await loadList(PRODUCTS_KEY, seedProducts, "products", DELETED_PRODUCTS);
  const sorted = list.sort((a, b) => String(a.n).localeCompare(String(b.n), undefined, { numeric: true }));
  // Display numbers are always sequential, so stale numbers saved in a
  // browser can never show as duplicates after seed renumbering.
  return sorted.map((item, index) => ({ ...item, n: String(index + 1).padStart(2, "0") }));
}

export async function createProduct(product) {
  const url = apiUrl("/products");
  // TODO: replace with backend API call — POST url
  void url;
  const list = await loadList(PRODUCTS_KEY, seedProducts, "products", DELETED_PRODUCTS);
  const n = product.n || nextProductNumber(list);
  const next = {
    id: `prod-${Date.now()}`,
    n,
    title: product.title,
    icon: product.icon || "hardware",
    img: product.img || "",
    brands: product.brands || "",
    desc: product.desc || "",
    group: product.group || "",
    order: Number.isFinite(Number(product.order)) ? Number(product.order) : null,
    mrp: product.mrp ?? null,
    price: product.price ?? null,
    unit: product.unit || "",
    brandRates: product.brandRates || null,
    brandOrder: Array.isArray(product.brandOrder) ? product.brandOrder : null,
    ratePerKg: product.ratePerKg ?? null,
    managed: true,
  };
  const persisted = await writeProducts([...list, next]);
  return { ...next, persisted };
}

export async function updateProduct(id, patch) {
  const url = apiUrl(`/products/${id}`);
  // TODO: replace with backend API call — PATCH url
  void url;
  const clean = Object.fromEntries(
    Object.entries(patch || {}).filter(([, value]) => value !== undefined)
  );
  const current = await loadList(PRODUCTS_KEY, seedProducts, "products", DELETED_PRODUCTS);
  const list = current.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      ...clean,
      id,
      managed: true,
    };
  });
  const persisted = await writeProducts(list);
  const saved = list.find((item) => item.id === id) || null;
  return saved ? { ...saved, persisted } : null;
}

export async function deleteProduct(id) {
  const url = apiUrl(`/products/${id}`);
  // TODO: replace with backend API call — DELETE url
  void url;
  const list = await loadList(PRODUCTS_KEY, seedProducts, "products", DELETED_PRODUCTS);
  const deleted = (await readStored(DELETED_PRODUCTS)) || [];
  const nextDeleted = deleted.includes(id) ? deleted : [...deleted, id];
  const persisted = await writeProducts(
    list.filter((item) => item.id !== id),
    nextDeleted
  );
  return { ok: persisted };
}

export async function getEnquiryMaterials() {
  const url = apiUrl("/enquiry-materials");
  // TODO: replace with backend API call — GET url
  void url;
  const list = await loadList(
    ENQUIRY_MATERIALS_KEY,
    seedEnquiryMaterials,
    "enquiryMaterials",
    DELETED_ENQUIRY_MATERIALS
  );
  return list
    .map((item, index) => normalizeEnquiryMaterial(item, index + 1))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

export async function createEnquiryMaterial(material) {
  const url = apiUrl("/enquiry-materials");
  // TODO: replace with backend API call — POST url
  void url;
  const list = await getEnquiryMaterials();
  const order =
    Number.isFinite(Number(material.order)) && Number(material.order) > 0
      ? Number(material.order)
      : list.reduce((max, item) => Math.max(max, item.order || 0), 0) + 1;
  const next = normalizeEnquiryMaterial(
    {
      ...material,
      id: `enq-${Date.now()}`,
      order,
      managed: true,
    },
    order
  );
  if (!next.title) return null;
  const persisted = await writeEnquiryMaterials([...list, next]);
  return { ...next, persisted };
}

export async function updateEnquiryMaterial(id, patch) {
  const url = apiUrl(`/enquiry-materials/${id}`);
  // TODO: replace with backend API call — PATCH url
  void url;
  const clean = Object.fromEntries(
    Object.entries(patch || {}).filter(([, value]) => value !== undefined)
  );
  const current = await getEnquiryMaterials();
  const list = current.map((item, index) => {
    if (item.id !== id) return item;
    return normalizeEnquiryMaterial(
      {
        ...item,
        ...clean,
        id,
        managed: true,
      },
      Number.isFinite(Number(clean.order)) ? Number(clean.order) : item.order || index + 1
    );
  });
  const persisted = await writeEnquiryMaterials(list);
  const saved = list.find((item) => item.id === id) || null;
  return saved ? { ...saved, persisted } : null;
}

export async function deleteEnquiryMaterial(id) {
  const url = apiUrl(`/enquiry-materials/${id}`);
  // TODO: replace with backend API call — DELETE url
  void url;
  const list = await getEnquiryMaterials();
  const deleted = (await readStored(DELETED_ENQUIRY_MATERIALS)) || [];
  const nextDeleted = deleted.includes(id) ? deleted : [...deleted, id];
  const persisted = await writeEnquiryMaterials(
    list.filter((item) => item.id !== id),
    nextDeleted
  );
  return { ok: persisted };
}

function catalogueKey(title) {
  return String(title || "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Single merged list for the admin desk: one row per item.
 * Catalogue products (photo, brands, desc) joined with contact enquiry
 * config (quantity, kind, dropdowns) by title. Enquiry-only items
 * (e.g. Tile Flex, no catalogue photo) still appear once, with no image.
 */
export async function getCatalogueItems() {
  const [products, materials] = await Promise.all([getProducts(), getEnquiryMaterials()]);
  const materialByTitle = new Map(materials.map((m) => [catalogueKey(m.title), m]));
  const usedMaterialIds = new Set();

  const items = products.map((product, index) => {
    const material = materialByTitle.get(catalogueKey(product.title)) || null;
    if (material) usedMaterialIds.add(material.id);
    const fallbackOrder = Number.parseInt(String(product.n), 10);
    const enquiry = material || {
      quantity: true,
      kind: "fields",
      selects: [],
      order: Number.isFinite(fallbackOrder) ? fallbackOrder : index + 1,
    };
    return {
      id: product.id,
      productId: product.id,
      enquiryId: material?.id || null,
      title: product.title,
      n: product.n,
      icon: product.icon || "",
      img: product.img || "",
      brands: product.brands || "",
      desc: product.desc || "",
      group: product.group || "",
      mrp: product.mrp ?? null,
      price: product.price ?? null,
      unit: product.unit || "",
      brandRates: product.brandRates || null,
      brandOrder: Array.isArray(product.brandOrder) ? product.brandOrder : null,
      ratePerKg: product.ratePerKg ?? null,
      order:
        (Number.isFinite(Number(product.order)) && Number(product.order) > 0
          ? Number(product.order)
          : null) ??
        enquiry.order ??
        (Number.isFinite(fallbackOrder) ? fallbackOrder : index + 1),
      quantity: enquiry.quantity !== false,
      kind: enquiry.kind || "fields",
      selects: enquiry.selects || [],
      hasProduct: true,
      hasEnquiry: Boolean(material),
      managed: Boolean(product.managed || material?.managed),
    };
  });

  for (const material of materials) {
    if (usedMaterialIds.has(material.id)) continue;
    items.push({
      id: material.id,
      productId: null,
      enquiryId: material.id,
      title: material.title,
      n: "",
      icon: "",
      img: "",
      brands: "",
      desc: "",
      group: material.group || "",
      mrp: null,
      price: null,
      unit: "",
      brandRates: null,
      brandOrder: null,
      ratePerKg: null,
      order: material.order,
      quantity: material.quantity !== false,
      kind: material.kind || "fields",
      selects: material.selects || [],
      hasProduct: false,
      hasEnquiry: true,
      managed: Boolean(material.managed),
    });
  }

  return items.sort(
    (a, b) =>
      (a.order - b.order) ||
      String(a.n).localeCompare(String(b.n), undefined, { numeric: true }) ||
      a.title.localeCompare(b.title)
  );
}

/**
 * Save one merged item: product fields (photo/brands/desc) when a photo
 * exists or the product already exists, plus contact enquiry fields.
 * Returns the ids now stored in each list.
 */
export async function saveCatalogueItem({ productId = null, enquiryId = null, product, enquiry }) {
  let newProductId = productId || null;
  let newEnquiryId = enquiryId || null;
  let persisted = false;

  if (product && (product.img || productId)) {
    if (productId) {
      const saved = await updateProduct(productId, product);
      persisted = persisted || saved?.persisted;
      newProductId = productId;
    } else if (product.img) {
      const saved = await createProduct(product);
      persisted = persisted || saved?.persisted;
      newProductId = saved?.id || null;
    }
  }

  if (enquiry) {
    if (enquiryId) {
      const saved = await updateEnquiryMaterial(enquiryId, enquiry);
      persisted = persisted || saved?.persisted;
      newEnquiryId = enquiryId;
    } else {
      const saved = await createEnquiryMaterial(enquiry);
      if (saved) {
        persisted = persisted || saved.persisted;
        newEnquiryId = saved.id;
      }
    }
  }

  return { ok: Boolean(newProductId || newEnquiryId), persisted, productId: newProductId, enquiryId: newEnquiryId };
}

export async function deleteCatalogueItem({ productId, enquiryId }) {
  let ok = false;
  if (productId) {
    const result = await deleteProduct(productId);
    ok = ok || result?.ok;
  }
  if (enquiryId) {
    const result = await deleteEnquiryMaterial(enquiryId);
    ok = ok || result?.ok;
  }
  return { ok };
}

function normalizeCategory(item, index = 0) {
  const label = String(item?.label || "").trim();
  if (!label) return null;
  const id = String(item?.id || slugCategoryId(label)).trim() || slugCategoryId(label);
  return {
    id,
    label,
    order: Number.isFinite(Number(item?.order)) ? Number(item.order) : index + 1,
  };
}

export async function getProductCategories() {
  const url = apiUrl("/product-categories");
  void url;
  if (memory.productCategories) return clone(memory.productCategories);
  if (typeof window === "undefined") return clone(DEFAULT_PRODUCT_CATEGORIES);
  const stored = await readStored(PRODUCT_CATEGORIES_KEY);
  const list = Array.isArray(stored)
    ? stored.map((item, index) => normalizeCategory(item, index)).filter(Boolean)
    : clone(DEFAULT_PRODUCT_CATEGORIES);
  const ordered = list.length
    ? list.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
    : clone(DEFAULT_PRODUCT_CATEGORIES);
  memory.productCategories = clone(ordered);
  return clone(ordered);
}

export async function saveProductCategories(categories) {
  const url = apiUrl("/product-categories");
  void url;
  const list = (Array.isArray(categories) ? categories : [])
    .map((item, index) => normalizeCategory(item, index))
    .filter(Boolean);
  const seen = new Set();
  const unique = [];
  for (const item of list) {
    let id = item.id;
    if (seen.has(id)) id = `${id}-${unique.length + 1}`;
    seen.add(id);
    unique.push({ ...item, id, order: unique.length + 1 });
  }
  memory.productCategories = clone(unique);
  const persisted = await persist(PRODUCT_CATEGORIES_KEY, unique);
  return { ok: persisted, categories: clone(unique), persisted };
}

/**
 * Reorder catalogue rows by catalogue item id (product or enquiry id).
 * Writes sequential order onto products and enquiry materials.
 */
export async function reorderCatalogueItems(orderedIds) {
  const ids = Array.isArray(orderedIds) ? orderedIds.filter(Boolean) : [];
  if (!ids.length) return { ok: false, persisted: false };

  const items = await getCatalogueItems();
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered = [];
  const seen = new Set();
  for (const id of ids) {
    const item = byId.get(id);
    if (!item || seen.has(id)) continue;
    seen.add(id);
    ordered.push(item);
  }
  for (const item of items) {
    if (seen.has(item.id)) continue;
    ordered.push(item);
  }

  let persisted = true;
  for (let index = 0; index < ordered.length; index += 1) {
    const item = ordered[index];
    const order = index + 1;
    if (item.productId) {
      const saved = await updateProduct(item.productId, { order });
      persisted = persisted && Boolean(saved?.persisted);
    }
    if (item.enquiryId) {
      const saved = await updateEnquiryMaterial(item.enquiryId, { order });
      persisted = persisted && Boolean(saved?.persisted);
    }
  }

  memory.products = null;
  memory.enquiryMaterials = null;
  return { ok: true, persisted };
}

async function appendSubmission(key, record) {
  const existing = (await readStored(key)) || [];
  const items = Array.isArray(existing) ? existing.slice() : [];
  items.unshift(record);
  const trimmed = items.slice(0, SUBMIT_CAP);
  const persisted = await persist(key, trimmed);
  return { ok: true, persisted, id: record.id };
}

async function postRemote(path, body) {
  const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  if (!base) return null;
  try {
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, remote: true };
    return { ok: true, remote: true };
  } catch {
    return { ok: false, remote: true };
  }
}

/**
 * Careers submit — POSTs to the yard backend when NEXT_PUBLIC_API_URL is set,
 * and always stores a copy in this browser (localStorage / IndexedDB).
 * Resume file bytes are not uploaded yet; only { name, size, type } metadata.
 */
export async function submitApplication(application) {
  const record = {
    id: `app-${Date.now()}`,
    createdAt: Date.now(),
    ...application,
  };
  const remote = await postRemote("/applications", record);
  const local = await appendSubmission(APPLICATIONS_KEY, record);
  return {
    ok: Boolean(remote?.ok || local.persisted || local.ok),
    persisted: Boolean(local.persisted),
    remote: Boolean(remote?.ok),
    id: record.id,
  };
}

/**
 * Enquiry submit — POSTs to the yard backend when NEXT_PUBLIC_API_URL is set,
 * and always stores a copy in this browser (localStorage / IndexedDB).
 * Callers must open WhatsApp in the submit click itself; awaiting this
 * first lets the browser block the new tab.
 */
export async function submitEnquiry(enquiry) {
  const record = {
    id: `enq-${Date.now()}`,
    createdAt: Date.now(),
    ...enquiry,
  };
  const remote = await postRemote("/enquiries", record);
  const local = await appendSubmission(ENQUIRIES_KEY, record);
  return {
    ok: Boolean(remote?.ok || local.persisted || local.ok),
    persisted: Boolean(local.persisted),
    remote: Boolean(remote?.ok),
    id: record.id,
  };
}

/** Saved enquiries from this browser (newest first). */
export async function listEnquiries() {
  const items = (await readStored(ENQUIRIES_KEY)) || [];
  return Array.isArray(items) ? clone(items) : [];
}

/** Saved career applications from this browser (newest first). */
export async function listApplications() {
  const items = (await readStored(APPLICATIONS_KEY)) || [];
  return Array.isArray(items) ? clone(items) : [];
}
