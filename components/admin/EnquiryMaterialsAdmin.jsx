"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { deleteEnquiryMaterial, getEnquiryMaterials } from "@/lib/api";

function kindLabel(kind) {
  if (kind === "tmt-bars") return "TMT bars chart";
  if (kind === "tmt-rings") return "TMT rings chart";
  return "Custom fields";
}

export default function EnquiryMaterialsAdmin() {
  const [items, setItems] = useState([]);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);

  const load = () => getEnquiryMaterials().then(setItems);

  useEffect(() => {
    load();
  }, []);

  const onDelete = async () => {
    if (!pending) return;
    const material = pending;
    setPending(null);
    const result = await deleteEnquiryMaterial(material.id);
    if (!result?.ok) {
      setNoticeBad(true);
      setNotice("Could not store this change. The material will come back after a refresh.");
      return;
    }
    setNotice("");
    load();
  };

  return (
    <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-12 md:px-10 md:pb-24 md:pt-16">
      <AdminNav current="/admin/enquiry" />

      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Link href="/admin/enquiry/new" className="btn btn-solid">
          Add material
        </Link>
        <p className="max-w-[48ch] text-sm leading-relaxed text-bone-600">
          These chips and dropdowns appear on the contact enquiry form. Edits stay in this browser until a server is connected.
        </p>
      </div>

      {notice ? (
        <p className={`mb-6 font-mono text-[12px] uppercase tracking-[0.14em] ${noticeBad ? "text-sand" : "text-steel"}`}>
          {notice}
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((material) => (
          <li
            key={material.id}
            className="flex flex-col border border-bone/10 bg-ink-800 p-5 md:p-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-bone-600">
              {String(material.order).padStart(2, "0")}
              {material.managed ? " · Added here" : ""}
              {" · "}
              {kindLabel(material.kind)}
              {material.quantity ? " · Qty" : ""}
              {material.selects?.length
                ? ` · ${material.selects.length} dropdown${material.selects.length === 1 ? "" : "s"}`
                : ""}
            </p>
            <p className="mt-3 font-display text-xl uppercase leading-tight tracking-wide text-bone">
              {material.title}
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-6">
              <Link href={`/admin/enquiry/${material.id}`} className="btn btn-solid !px-4 !py-2.5">
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setPending(material)}
                className="btn btn-solid !px-4 !py-2.5"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {pending ? (
        <ConfirmDialog
          title="Remove this material?"
          body={`"${pending.title}" will leave the contact enquiry chips in this browser.`}
          confirmLabel="Delete"
          onCancel={() => setPending(null)}
          onConfirm={onDelete}
        />
      ) : null}
    </div>
  );
}
