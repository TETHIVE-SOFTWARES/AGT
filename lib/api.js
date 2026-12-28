import { DEFAULT_PRODUCT_CATEGORIES, slugCategoryId } from "@/data/product-categories";

/**
 * Client-side data access. Every call goes to the Next.js API routes in
 * app/api, which read and write PostgreSQL (lib/server/repo.js).
 * Server components must import lib/server/repo.js directly instead.
 *
 * Writes need the yard-desk cookie; a rejected write resolves with
 * persisted: false so the desk never claims a save the server refused.
 */

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, { cache: "no-store", ...options });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      message = (await response.json()).error || message;
    } catch {}
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

async function write(run) {
  try {
    return { ...(await run()), persisted: true };
  } catch (error) {
    console.error(error);
    return { persisted: false, error: error.message };
  }
}

async function remove(path) {
  try {
    await request(path, { method: "DELETE" });
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false, error: error.message };
  }
}

export function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "item";
}

/* ---------- Events ---------- */

/** Newest first. Pass { order: "oldest" } for the homepage Record. */
export async function getEvents(options = {}) {
  const list = await request("/events");
  if (options.order === "oldest") list.reverse();
  return list;
}

export async function getEventBySlug(slug) {
  try {
    return await request(`/events/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export function createEvent(event) {
  return write(() =>
    request(
      "/events",
      json("POST", {
        slug: event.slug,
        title: event.title,
        date: event.date,
        summary: event.summary,
        description: event.description,
        products: event.products || [],
        coverImage: event.coverImage || "",
        gallery: event.gallery || [],
        featured: Boolean(event.featured),
      })
    )
  );
}

export function updateEvent(id, patch) {
  return write(() => request(`/events/${encodeURIComponent(id)}`, json("PATCH", patch)));
}

export function deleteEvent(id) {
  return remove(`/events/${encodeURIComponent(id)}`);
}

// Uploads are capped at 4 MB, and phone photos are often 5-12 MB,
// so photos are shrunk in the browser first. Small files go up untouched.
const UPLOAD_TARGET = 3.5 * 1024 * 1024;
const UPLOAD_MAX_SIDE = 2400;

async function shrinkImage(file) {
  const skip = file.size <= UPLOAD_TARGET || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type);
  if (skip || typeof createImageBitmap === "undefined") return file;
  try {
    const bitmap = await createImageBitmap(file);
    let side = Math.min(1, UPLOAD_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const keepAlpha = /png|webp/i.test(file.type);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * side));
      canvas.height = Math.max(1, Math.round(bitmap.height * side));
      const ctx = canvas.getContext("2d");
      const encode = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));
      const paint = (background) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (background) {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      };
      let type = "image/webp";
      let blob = null;
      if (keepAlpha) {
        paint(false);
        blob = await encode(type);
      }
      // Photos, or older Safari (which silently returns PNG for webp): white-backed JPEG.
      if (!blob || blob.type !== type) {
        type = "image/jpeg";
        paint(true);
        blob = await encode(type);
      }
      if (blob && blob.size <= UPLOAD_TARGET) {
        const ext = type === "image/webp" ? "webp" : "jpg";
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + "." + ext, { type });
      }
      side *= 0.75;
    }
  } catch (error) {
    console.error("Could not shrink image", error);
  }
  return file;
}

/**
 * @param {File} file
 * @returns {Promise<{ url: string }>}  a /api/uploads/<id> path the site can render
 */
export async function uploadImage(file) {
  const body = new FormData();
  body.append("file", await shrinkImage(file));
  return request("/uploads", { method: "POST", body });
}

/* ---------- Jobs ---------- */

export function getJobs() {
  return request("/jobs");
}

export function createJob(job) {
  const next = {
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
  for (const key of ["company", "qualification", "experience", "skills", "workingHours"]) {
    if (job[key] !== undefined) next[key] = job[key];
  }
  if (next.poster) next.image = next.poster;
  return write(() => request("/jobs", json("POST", next)));
}

export function updateJob(id, patch) {
  const next = { ...patch };
  if ("poster" in patch || "image" in patch) {
    const picture = patch.poster || patch.image || "";
    next.poster = picture;
    next.image = picture;
  }
  return write(() => request(`/jobs/${encodeURIComponent(id)}`, json("PATCH", next)));
}

export function deleteJob(id) {
  return remove(`/jobs/${encodeURIComponent(id)}`);
}

/* ---------- Products ---------- */

export function getProducts() {
  return request("/products");
}

export function createProduct(product) {
  return write(() =>
    request(
      "/products",
      json("POST", {
        n: product.n || undefined,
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
        brandImgs: product.brandImgs || null,
        logo: product.logo || "",
        brandLogos: product.brandLogos || null,
        ratePerKg: product.ratePerKg ?? null,
        tmtChart: product.tmtChart || null,
      })
    )
  );
}

export function updateProduct(id, patch) {
  return write(() => request(`/products/${encodeURIComponent(id)}`, json("PATCH", patch)));
}

export function deleteProduct(id) {
  return remove(`/products/${encodeURIComponent(id)}`);
}

/* ---------- Card order (All + each category) ---------- */

export async function getCardOrders() {
  try {
    return await request("/card-order");
  } catch {
    return {};
  }
}

export async function saveCardOrder(scope, keys) {
  return write(() => request("/card-order", json("PUT", { scope, keys })));
}

/* ---------- Home-page product strip ---------- */

export function getHomeSlides() {
  return request("/home-slides");
}

export function createHomeSlide(slide) {
  return write(() =>
    request(
      "/home-slides",
      json("POST", {
        title: slide.title,
        icon: slide.icon || "hardware",
        img: slide.img || "",
        order: Number.isFinite(Number(slide.order)) ? Number(slide.order) : 9999,
      })
    )
  );
}

export function updateHomeSlide(id, patch) {
  return write(() => request(`/home-slides/${encodeURIComponent(id)}`, json("PATCH", patch)));
}

export function deleteHomeSlide(id) {
  return remove(`/home-slides/${encodeURIComponent(id)}`);
}

/* ---------- Contact-form materials ---------- */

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
          if (field.prices && typeof field.prices === "object") {
            const prices = {};
            for (const option of options) {
              const raw = field.prices[option];
              const value = raw === "" || raw == null ? NaN : Number(String(raw).replace(/,/g, ""));
              if (Number.isFinite(value) && value >= 0) prices[option] = value;
            }
            if (Object.keys(prices).length) next.prices = prices;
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

export async function getEnquiryMaterials() {
  const list = await request("/enquiry-materials");
  return list
    .map((item, index) => normalizeEnquiryMaterial(item, index + 1))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

export async function createEnquiryMaterial(material) {
  const list = await getEnquiryMaterials();
  const order =
    Number.isFinite(Number(material.order)) && Number(material.order) > 0
      ? Number(material.order)
      : list.reduce((max, item) => Math.max(max, item.order || 0), 0) + 1;
  const next = normalizeEnquiryMaterial({ ...material, order, managed: true }, order);
  if (!next.title) return null;
  delete next.id;
  return write(() => request("/enquiry-materials", json("POST", next)));
}

export async function updateEnquiryMaterial(id, patch) {
  const list = await getEnquiryMaterials();
  const current = list.find((item) => item.id === id);
  if (!current) return null;
  const next = normalizeEnquiryMaterial(
    { ...current, ...patch, id, managed: true },
    Number.isFinite(Number(patch.order)) ? Number(patch.order) : current.order
  );
  return write(() => request(`/enquiry-materials/${encodeURIComponent(id)}`, json("PATCH", next)));
}

export function deleteEnquiryMaterial(id) {
  return remove(`/enquiry-materials/${encodeURIComponent(id)}`);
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
  // Two enquiry entries can share a title (an accidental second "Cement"). The one with the
  // dropdowns / chart is the real one and joins the product; the other stays a separate row
  // so it can be deleted, instead of repeating every brand card.
  const weight = (m) => (m.selects?.length || 0) + (m.kind && m.kind !== "fields" ? 1000 : 0);
  const materialByTitle = new Map();
  for (const m of materials) {
    const key = catalogueKey(m.title);
    const current = materialByTitle.get(key);
    if (!current || weight(m) > weight(current)) materialByTitle.set(key, m);
  }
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
      brandImgs: product.brandImgs || null,
      logo: product.logo || "",
      brandLogos: product.brandLogos || null,
      ratePerKg: product.ratePerKg ?? null,
      tmtChart: product.tmtChart || null,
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
      brandImgs: null,
      logo: "",
      brandLogos: null,
      ratePerKg: null,
      tmtChart: null,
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

/* ---------- Product filter categories ---------- */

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

/** The /products filter pills. Falls back to the built-in list if the server has none yet. */
export async function getProductCategories() {
  try {
    const stored = await request("/product-categories");
    const list = Array.isArray(stored)
      ? stored.map((item, index) => normalizeCategory(item, index)).filter(Boolean)
      : [];
    if (list.length) return list.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
  } catch (error) {
    console.error(error);
  }
  return JSON.parse(JSON.stringify(DEFAULT_PRODUCT_CATEGORIES));
}

export async function saveProductCategories(categories) {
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
  try {
    const categories = await request("/product-categories", json("PUT", unique));
    return { ok: true, persisted: true, categories };
  } catch (error) {
    console.error(error);
    return { ok: false, persisted: false, categories: unique, error: error.message };
  }
}

/**
 * Reorder catalogue rows by catalogue item id (product or enquiry id).
 * One request writes the sequential order onto products and contact-form items.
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
    if (!seen.has(item.id)) ordered.push(item);
  }

  const rows = ordered.map((item, index) => ({
    productId: item.productId || null,
    enquiryId: item.enquiryId || null,
    order: index + 1,
  }));
  try {
    await request("/catalogue-order", json("PUT", { items: rows }));
    return { ok: true, persisted: true };
  } catch (error) {
    console.error(error);
    return { ok: false, persisted: false, error: error.message };
  }
}

/**
 * Number that receives the enquiry messages (country code, digits only).
 * Defaults to the yard's number, 916385801701. Set NEXT_PUBLIC_ENQUIRY_WHATSAPP to override.
 */
const ENQUIRY_WHATSAPP = (process.env.NEXT_PUBLIC_ENQUIRY_WHATSAPP || "916385801701").replace(/\D/g, "");

/**
 * WhatsApp prefill for the contact forms. Open it inside the click handler,
 * not after an await, or the browser blocks the new tab.
 */
export function enquiryWhatsAppUrl(enquiry = {}) {
  const items = Array.isArray(enquiry.products) ? enquiry.products.filter(Boolean) : [];
  const lookingFor = items.length
    ? ["Looking for:", ...items.map((item) => `• ${item}`)].join("\n")
    : `Looking for: ${enquiry.service || enquiry.enquiryType || "—"}`;
  const text = [
    "Hello Ambika Global Traders, I'd like to enquire.",
    "",
    `Name: ${enquiry.name || "—"}`,
    `Phone: ${enquiry.phone || "—"}`,
    enquiry.email ? `Email: ${enquiry.email}` : null,
    lookingFor,
    enquiry.stage ? `Stage: ${enquiry.stage}` : null,
    enquiry.town ? `Delivery town: ${enquiry.town}` : null,
    enquiry.preferred ? `Preferred contact: ${enquiry.preferred}` : null,
    enquiry.message ? `\nMessage: ${enquiry.message}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
  return `https://wa.me/${ENQUIRY_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/**
 * Opens WhatsApp with the message already typed. Must be called straight from
 * the click handler. If the browser blocks the new tab, this tab goes instead.
 */
export function openWhatsApp(enquiry) {
  const url = enquiryWhatsAppUrl(enquiry);
  const tab = window.open(url, "_blank", "noopener");
  if (!tab) window.location.href = url;
}

/**
 * POST /api/enquiries — saved in PostgreSQL and emailed over SMTP.
 * keepalive lets the request finish even if the visitor has already been
 * sent on to WhatsApp. Resolves { ok: false } instead of throwing.
 */
export async function submitEnquiry(enquiry) {
  try {
    const response = await fetch("/api/enquiries", { ...json("POST", enquiry), keepalive: true });
    if (!response.ok) return { ok: false, error: (await response.json().catch(() => ({}))).error };
    return await response.json();
  } catch (error) {
    console.error(error);
    return { ok: false, error: error.message };
  }
}

/** POST /api/applications as multipart so the resume file travels with the form. */
export async function submitApplication(application, resumeFile) {
  const body = new FormData();
  for (const [key, value] of Object.entries(application)) {
    if (key === "resume" || value === undefined || value === null) continue;
    body.append(key, String(value));
  }
  if (resumeFile) body.append("resume", resumeFile);
  try {
    const response = await fetch("/api/applications", { method: "POST", body });
    if (!response.ok) return { ok: false, error: (await response.json().catch(() => ({}))).error };
    return await response.json();
  } catch (error) {
    console.error(error);
    return { ok: false, error: error.message };
  }
}
