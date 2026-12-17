import Link from "next/link";
import { logoutAdmin } from "@/app/agt-master/actions";

export default function AdminNav({ current }) {
  const item = (href, label) => (
    <Link
      href={href}
      aria-current={current === href ? "page" : undefined}
      className={`link-sweep font-mono text-[14px] uppercase tracking-[0.18em] ${
        current === href ? "text-bone" : "text-bone-600"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="mb-10 flex flex-wrap items-center gap-6 border-b border-bone/10 pb-6">
      {item("/agt-master", "Desk")}
      {item("/agt-master/events", "Events")}
      {item("/agt-master/careers", "Careers")}
      {item("/agt-master/home-products", "Home Products")}
      {item("/agt-master/products", "Products & Enquiry")}
      <form action={logoutAdmin} className="ml-auto">
        <button type="submit" className="link-sweep font-mono text-[14px] uppercase tracking-[0.18em] text-bone-600">
          Log out
        </button>
      </form>
    </div>
  );
}
