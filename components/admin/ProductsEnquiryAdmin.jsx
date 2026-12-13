"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import Cover from "@/components/Cover";
import { deleteCatalogueItem, getCatalogueItems } from "@/lib/api";

function kindLabel(kind) {
  if (kind === "tmt-bars") return "TMT bars chart";
  if (kind === "tmt-rings") return "TMT rings chart";
  return "Custom fields";
}

export default function ProductsEnquiryAdmin() {
  const [items, setItems] = useState([]);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);

  const load = () => getCatalogueItems().then(setItems);

  useEffect(() => {
    load();
  }, []);

  const onDelete = async () => {
    if (!pending) return;
    const item = pending;
    setPending(null);
    const result = await deleteCatalogueItem({
      productId: item.productId,
      enquiryId: item.enquiryId,
    });
    if (!result?.ok) {
      setNoticeBad(true);
      setNotice("Could not store this change. The item will come back after a refresh.");
      return;
    }
    setNotice("");
    load();
  };

  return (
    <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
      <AdminNav current="/admin/products" />

      <div className="mb-8">
        <Link href="/admin/products/new" className="btn btn-solid">
          Add item
        </Link>
      </div>

      {notice ? (
        <p className={`mb-6 font-mono text-[14px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <ul className="border-t border-bone/10">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-4 border-b border-bone/10 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-4">
              {item.img ? (
                <div className="on-dark relative h-16 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                  <Cover src={item.img} alt="" sizes="80px" fit="contain" className="absolute inset-0" />
                </div>
              ) : (
                <div className="flex h-16 w-20 shrink-0 items-center justify-center border border-dashed border-bone/25 bg-ink">
                  <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-bone-600">No photo</span>
                </div>
              )}
              <div className="min-w-0">
                <p className="font-mono text-[14px] uppercase tracking-[0.16em] text-bone-600">
                  {String(item.order).padStart(2, "0")}
                  {item.managed ? " · Added here" : ""}
                  {" · "}
                  {item.hasProduct ? "Catalogue" : "Contact only"}
                  {" · "}
                  {kindLabel(item.kind)}
                  {item.quantity ? " · Qty" : ""}
                  {item.selects?.length
                    ? ` · ${item.selects.length} dropdown${item.selects.length === 1 ? "" : "s"}`
                    : ""}
                </p>
                <p className="truncate font-display text-lg uppercase tracking-wide text-bone">{item.title}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={`/admin/products/${item.id}`} className="btn btn-ghost !px-5 !py-3">
                Edit
              </Link>
              <button type="button" onClick={() => setPending(item)} className="btn btn-ghost !px-5 !py-3">
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {pending ? (
        <ConfirmDialog
          title={pending.title}
          body={
            pending.hasProduct
              ? "This will remove the product from the homepage, /products catalogue, and contact enquiry form in this browser."
              : "This will remove it from the contact enquiry form in this browser."
          }
          onConfirm={onDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
