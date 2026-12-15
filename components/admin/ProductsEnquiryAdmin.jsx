"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Cover from "@/components/Cover";
import { slugCategoryId } from "@/data/product-categories";
import {
  deleteCatalogueItem,
  getCatalogueItems,
  getProductCategories,
  reorderCatalogueItems,
  saveProductCategories,
  updateProduct,
} from "@/lib/api";
import {
  defaultGroupForTitle,
  expandChildMeta,
  expandChildrenForItem,
  expandKindForItem,
} from "@/lib/build-product-cards";

function kindLabel(kind) {
  if (kind === "tmt-bars") return "TMT bars chart";
  if (kind === "tmt-rings") return "TMT rings chart";
  return "Custom fields";
}

function resolveItemGroup(item, categoryIds) {
  if (item.group && categoryIds.has(item.group)) return item.group;
  const fallback = defaultGroupForTitle(item.title);
  if (categoryIds.has(fallback)) return fallback;
  return [...categoryIds][0] || fallback || "";
}

function withLocalOrder(list) {
  return list.map((item, index) => ({ ...item, order: index + 1 }));
}

function moveInList(list, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export default function ProductsEnquiryAdmin() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [pending, setPending] = useState(null);
  const [pendingCategory, setPendingCategory] = useState(null);
  const [pendingBrand, setPendingBrand] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [categoriesDirty, setCategoriesDirty] = useState(false);
  const [dirtyScopes, setDirtyScopes] = useState(() => new Set());
  const productsDirty = dirtyScopes.size > 0;
  const setProductsDirty = (on, scope) =>
    setDirtyScopes((current) => {
      if (!on) return new Set();
      return new Set(current).add(scope);
    });
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const editInputRef = useRef(null);

  const load = async () => {
    const [list, cats] = await Promise.all([getCatalogueItems(), getProductCategories()]);
    setItems(list);
    setCategories(cats);
    setCategoriesDirty(false);
    setProductsDirty(false);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!editingCategoryId) return;
    editInputRef.current?.focus();
    editInputRef.current?.select();
  }, [editingCategoryId]);

  const categoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const groupedProducts = useMemo(() => {
    const buckets = new Map(categories.map((cat) => [cat.id, []]));
    const orphan = [];
    const sorted = [...items].sort(
      (a, b) =>
        (a.order - b.order) ||
        String(a.title).localeCompare(String(b.title))
    );
    for (const item of sorted) {
      const group = resolveItemGroup(item, categoryIds);
      if (buckets.has(group)) buckets.get(group).push(item);
      else orphan.push(item);
    }
    // Each category keeps its own order (catOrder); items without one follow the main order.
    const rank = (item, id) => {
      const n = Number(item.catOrder?.[id]);
      return Number.isFinite(n) ? n : 1e6 + (Number(item.order) || 0);
    };
    const sections = categories.map((cat) => ({
      category: cat,
      items: [...(buckets.get(cat.id) || [])].sort((a, b) => rank(a, cat.id) - rank(b, cat.id)),
    }));
    if (orphan.length) {
      sections.push({
        category: { id: "__other", label: "Uncategorised" },
        items: orphan,
      });
    }
    return sections;
  }, [categories, categoryIds, items]);

  const allItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => (a.order - b.order) || String(a.title).localeCompare(String(b.title))
      ),
    [items]
  );

  const flash = (message, bad = false) => {
    setNoticeBad(bad);
    setNotice(message);
  };

  const onAddCategory = (event) => {
    event.preventDefault();
    const label = newCategory.trim();
    if (!label) return;
    let id = slugCategoryId(label);
    const used = new Set(categories.map((c) => c.id));
    if (used.has(id)) id = `${id}-${Date.now().toString(36).slice(-4)}`;
    setCategories((current) => [...current, { id, label, order: current.length + 1 }]);
    setCategoriesDirty(true);
    setNewCategory("");
  };

  const onRenameCategory = (id, label) => {
    setCategories((current) =>
      current.map((cat) => (cat.id === id ? { ...cat, label } : cat))
    );
    setCategoriesDirty(true);
  };

  const requestDeleteCategory = (cat) => {
    const inUse = items.some((item) => resolveItemGroup(item, categoryIds) === cat.id);
    if (inUse) {
      flash("Move products out of this category before deleting it.", true);
      return;
    }
    if (categories.length <= 1) {
      flash("Keep at least one category.", true);
      return;
    }
    setPendingCategory(cat);
  };

  const confirmDeleteCategory = () => {
    if (!pendingCategory) return;
    const id = pendingCategory.id;
    setPendingCategory(null);
    setCategories((current) =>
      current.filter((cat) => cat.id !== id).map((cat, index) => ({ ...cat, order: index + 1 }))
    );
    setCategoriesDirty(true);
  };

  const moveCategory = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    setCategories((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((cat, i) => ({ ...cat, order: i + 1 }));
    });
    setCategoriesDirty(true);
  };

  const saveCategories = async () => {
    const cleaned = categories
      .map((cat, index) => ({
        ...cat,
        label: String(cat.label || "").trim(),
        order: index + 1,
      }))
      .filter((cat) => cat.label);
    if (!cleaned.length) {
      flash("Keep at least one category.", true);
      return;
    }
    setBusy(true);
    const result = await saveProductCategories(cleaned);
    setBusy(false);
    if (!result?.persisted) {
      flash("Could not save categories. Your desk session may have expired — log in again and retry.", true);
      return;
    }
    setCategories(result.categories);
    setCategoriesDirty(false);
    flash("Categories saved. They drive the /products filter pills.");
  };

  /** Move one product to a new place in the All list or in a single category. */
  const repositionItem = (categoryId, from, to) => {
    const list =
      categoryId === "__all"
        ? allItems
        : groupedProducts.find((entry) => entry.category.id === categoryId)?.items;
    if (!list) return;
    const target = Math.max(0, Math.min(list.length - 1, to));
    if (from === target || from < 0 || from >= list.length) return;
    const next = [...list];
    const [picked] = next.splice(from, 1);
    next.splice(target, 0, picked);
    const position = new Map(next.map((item, index) => [item.id, index + 1]));
    setItems((current) =>
      current.map((item) => {
        const place = position.get(item.id);
        if (!place) return item;
        if (categoryId === "__all") return { ...item, order: place };
        return { ...item, catOrder: { ...(item.catOrder || {}), [categoryId]: place } };
      })
    );
    setProductsDirty(true, categoryId);
  };

  const moveItemInCategory = (categoryId, index, delta) => repositionItem(categoryId, index, index + delta);

  const moveBrand = (itemId, index, delta) => {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== itemId) return item;
        const children = expandChildrenForItem(item);
        const next = moveInList(children, index, delta);
        if (next === children) return item;
        return { ...item, brandOrder: next };
      })
    );
    setProductsDirty(true, "brands");
  };

  const confirmDeleteBrand = () => {
    if (!pendingBrand) return;
    const { itemId, brand } = pendingBrand;
    setPendingBrand(null);
    setItems((current) =>
      current.map((item) => {
        if (item.id !== itemId) return item;
        const children = expandChildrenForItem(item).filter((name) => name !== brand);
        return { ...item, brandOrder: children };
      })
    );
    setProductsDirty(true, "brands");
  };

  const saveProducts = async () => {
    setBusy(true);
    for (const scope of dirtyScopes) {
      if (scope === "brands") continue;
      const list =
        scope === "__all"
          ? allItems
          : groupedProducts.find((entry) => entry.category.id === scope)?.items || [];
      const orderResult = await reorderCatalogueItems(
        list.map((item) => item.id),
        scope === "__all" ? "all" : scope
      );
      if (!orderResult?.persisted) {
        setBusy(false);
        flash("Could not save the new order. Your desk session may have expired — log in again and retry.", true);
        await load();
        return;
      }
    }

    for (const item of items) {
      if (!item.productId || !Array.isArray(item.brandOrder)) continue;
      const saved = await updateProduct(item.productId, { brandOrder: item.brandOrder });
      if (!saved?.persisted) {
        setBusy(false);
        flash("Product order saved, but a brand order could not be stored.", true);
        await load();
        return;
      }
    }

    setBusy(false);
    setProductsDirty(false);
    flash("Product order saved on /products.");
    await load();
  };

  const onDelete = async () => {
    if (!pending) return;
    const item = pending;
    setPending(null);
    const result = await deleteCatalogueItem({
      productId: item.productId,
      enquiryId: item.enquiryId,
    });
    if (!result?.ok) {
      flash("Could not store this change. The item will come back after a refresh.", true);
      return;
    }
    setNotice("");
    load();
  };

  return (
    <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
      <AdminNav current="/admin/products" />

      <div className="mb-8 flex flex-wrap gap-3">
        <Link href="/admin/products/new" className="btn btn-solid">
          Add item
        </Link>
      </div>

      {notice ? (
        <p className={`mb-6 font-mono text-[14px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <section className="mb-14 border border-bone/10 bg-ink-800/40 p-5 md:p-8">
        <h2 className="font-display text-2xl uppercase tracking-wide text-bone md:text-3xl">Categories</h2>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          These labels become the filter pills on /products. Assign each product to a category when you edit it.
        </p>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          Use ↑ ↓ to change category order, then click Save categories.
        </p>

        <form onSubmit={onAddCategory} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block min-w-0 flex-1">
            <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-bone-600">
              New category
            </span>
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="e.g. Plumbing"
              className="mt-2 w-full border-b border-bone/25 bg-transparent py-3 text-[18px] text-bone outline-none focus:border-steel"
            />
          </label>
          <button type="submit" className="btn btn-ghost !px-6 !py-3" disabled={busy || !newCategory.trim()}>
            Add category
          </button>
        </form>

        <ul className="mt-8 border-t border-bone/10">
          <li className="flex flex-col gap-3 border-b border-bone/10 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="py-2 font-display text-lg uppercase tracking-wide text-bone">All</p>
              <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                Built-in · always first on /products · shows every product
              </p>
            </div>
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">Fixed</p>
          </li>
          {categories.map((cat, index) => {
            const editing = editingCategoryId === cat.id;
            return (
              <li
                key={cat.id}
                className="flex flex-col gap-3 border-b border-bone/10 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {editing ? (
                  <input
                    ref={editInputRef}
                    value={cat.label}
                    onChange={(e) => onRenameCategory(cat.id, e.target.value)}
                    onBlur={() => setEditingCategoryId(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") {
                        e.preventDefault();
                        setEditingCategoryId(null);
                      }
                    }}
                    className="min-w-0 flex-1 border-b border-steel bg-transparent py-2 font-display text-lg uppercase tracking-wide text-bone outline-none"
                  />
                ) : (
                  <p className="min-w-0 flex-1 py-2 font-display text-lg uppercase tracking-wide text-bone">
                    {cat.label}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy || index === 0}
                    onClick={() => moveCategory(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy || index === categories.length - 1}
                    onClick={() => moveCategory(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy}
                    onClick={() => setEditingCategoryId(cat.id)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !px-4 !py-2"
                    disabled={busy}
                    onClick={() => requestDeleteCategory(cat)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="btn btn-solid !px-6 !py-3"
            disabled={busy || !categoriesDirty}
            onClick={saveCategories}
          >
            {busy && categoriesDirty ? "Saving" : "Save categories"}
          </button>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl uppercase tracking-wide text-bone md:text-3xl">Products</h2>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-bone-600">
          Every category, and All, has its own order — moving a product in one does not move it in the others. Use ↑ ↓, or type a position number and press Enter to jump anywhere, then click Save product order.
        </p>

        <div className="mt-8 space-y-10">
          {[{ category: { id: "__all", label: "All" }, items: allItems }, ...groupedProducts].map((section) => (
            <div key={section.category.id} className="border border-bone/10 bg-ink-800/30 p-4 md:p-6">
              <h3 className="font-display text-xl uppercase tracking-wide text-bone md:text-2xl">
                {section.category.label}
              </h3>
              <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.14em] text-bone-600">
                {section.items.length
                  ? `${section.items.length} item${section.items.length === 1 ? "" : "s"} · ${section.category.id === "__all" ? "order shown on /products → All" : "reorder within this category"}`
                  : "No products in this category yet"}
              </p>

              <ul className="mt-5 border-t border-bone/10">
                {section.items.map((item, index) => {
                  const children = expandChildrenForItem(item);
                  const expand = expandKindForItem(item);
                  return (
                    <li key={item.id} className="border-b border-bone/10 py-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-4">
                          {item.img ? (
                            <div className="on-dark relative h-16 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                              <Cover src={item.img} alt="" sizes="80px" fit="contain" className="absolute inset-0" />
                            </div>
                          ) : (
                            <div className="flex h-16 w-20 shrink-0 items-center justify-center border border-dashed border-bone/25 bg-ink">
                              <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-bone-600">
                                No photo
                              </span>
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
                              {String(index + 1).padStart(2, "0")}
                              {item.managed ? " · Added here" : ""}
                              {" · "}
                              {item.hasProduct ? "Catalogue" : "Contact only"}
                              {" · "}
                              {kindLabel(item.kind)}
                              {expand ? ` · Expands to ${children.length}` : ""}
                            </p>
                            <p className="truncate font-display text-lg uppercase tracking-wide text-bone">
                              {item.title}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            key={`${section.category.id}-${item.id}-${index}`}
                            type="number"
                            min={1}
                            max={section.items.length}
                            defaultValue={index + 1}
                            disabled={busy}
                            aria-label={`Position of ${item.title}`}
                            title="Type a position and press Enter"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
                            }}
                            onBlur={(e) => {
                              const place = Number.parseInt(e.target.value, 10);
                              if (Number.isFinite(place)) repositionItem(section.category.id, index, place - 1);
                            }}
                            className="w-16 border-b border-bone/25 bg-transparent px-1 py-3 text-center font-mono text-[15px] text-bone outline-none focus:border-steel"
                          />
                          <button
                            type="button"
                            className="btn btn-ghost !px-4 !py-3"
                            disabled={busy || index === 0}
                            onClick={() => moveItemInCategory(section.category.id, index, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost !px-4 !py-3"
                            disabled={busy || index === section.items.length - 1}
                            onClick={() => moveItemInCategory(section.category.id, index, 1)}
                          >
                            ↓
                          </button>
                          <Link href={`/admin/products/${item.id}`} className="btn btn-ghost !px-5 !py-3">
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPending(item)}
                            className="btn btn-ghost !px-5 !py-3"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {children.length ? (
                        <ul className="mt-4 border-t border-bone/10 md:ml-6">
                          {children.map((child, childIndex) => {
                            const meta = expandChildMeta(item, child);
                            return (
                              <li
                                key={`${item.id}-${child}`}
                                className="flex flex-col gap-4 border-b border-bone/10 py-5 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="flex min-w-0 items-center gap-4">
                                  <div className="on-dark relative h-16 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                                    {meta.img ? (
                                      <Cover
                                        src={meta.img}
                                        alt=""
                                        sizes="80px"
                                        fit="contain"
                                        className="absolute inset-0"
                                      />
                                    ) : null}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
                                      {String(childIndex + 1).padStart(2, "0")}
                                      {" · Catalogue card"}
                                      {meta.logo ? " · Brand" : ""}
                                    </p>
                                    <p className="truncate font-display text-lg uppercase tracking-wide text-bone">
                                      {meta.title}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    className="btn btn-ghost !px-4 !py-3"
                                    disabled={busy || childIndex === 0}
                                    onClick={() => moveBrand(item.id, childIndex, -1)}
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost !px-4 !py-3"
                                    disabled={busy || childIndex === children.length - 1}
                                    onClick={() => moveBrand(item.id, childIndex, 1)}
                                  >
                                    ↓
                                  </button>
                                  <Link
                                    href={`/admin/products/${item.id}`}
                                    className="btn btn-ghost !px-5 !py-3"
                                  >
                                    Edit
                                  </Link>
                                  <button
                                    type="button"
                                    className="btn btn-ghost !px-5 !py-3"
                                    disabled={busy}
                                    onClick={() =>
                                      setPendingBrand({
                                        itemId: item.id,
                                        brand: child,
                                        title: meta.title,
                                      })
                                    }
                                  >
                                    Delete
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="btn btn-solid !px-6 !py-3"
            disabled={busy || !productsDirty}
            onClick={saveProducts}
          >
            {busy && productsDirty ? "Saving" : "Save product order"}
          </button>
        </div>
      </section>

      {pendingCategory ? (
        <ConfirmDialog
          title={pendingCategory.label}
          body="Remove this category from the list? Click Save categories afterward to keep the change."
          onConfirm={confirmDeleteCategory}
          onCancel={() => setPendingCategory(null)}
        />
      ) : null}

      {pendingBrand ? (
        <ConfirmDialog
          title={pendingBrand.title}
          body="Remove this card from /products under its parent item? Click Save product order afterward to keep the change."
          onConfirm={confirmDeleteBrand}
          onCancel={() => setPendingBrand(null)}
        />
      ) : null}

      {pending ? (
        <ConfirmDialog
          title={pending.title}
          body={
            pending.hasProduct
              ? "This will remove the product from the homepage, /products catalogue, and contact enquiry form."
              : "This will remove it from the contact enquiry form."
          }
          onConfirm={onDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
