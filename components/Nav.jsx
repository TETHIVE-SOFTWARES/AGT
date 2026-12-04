"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { initGsap } from "@/lib/anim";
import { company, nav } from "@/lib/data";

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const bar = useRef(null);
  const overlay = useRef(null);
  const tl = useRef(null);

  /* Hide the bar on scroll-down, reveal on scroll-up */
  useEffect(() => {
    const { gsap, ScrollTrigger } = initGsap();
    const st = ScrollTrigger.create({
      start: "top -120",
      end: 99999,
      onUpdate: (self) => {
        if (open) return;
        gsap.to(bar.current, {
          yPercent: self.direction === 1 && self.scroll() > 400 ? -130 : 0,
          duration: 0.5,
          ease: "power3.out",
        });
      },
    });
    return () => st.kill();
  }, [open]);

  /* Build the overlay timeline once */
  useEffect(() => {
    const { gsap } = initGsap();
    const ctx = gsap.context(() => {
      tl.current = gsap
        .timeline({
          paused: true,
          onReverseComplete: () => {
            if (overlay.current) overlay.current.style.pointerEvents = "none";
          },
        })
        .fromTo(
          ".ov-bg",
          { clipPath: "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "power4.inOut" }
        )
        .fromTo(
          ".ov-link > span",
          { yPercent: 115, rotate: 4 },
          {
            yPercent: 0,
            rotate: 0,
            duration: 0.85,
            ease: "power4.out",
            stagger: 0.06,
          },
          "-=0.4"
        )
        .fromTo(
          ".ov-meta",
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: "power3.out" },
          "-=0.5"
        );
    }, overlay);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!tl.current || !overlay.current) return;
    if (open) {
      const { gsap } = initGsap();
      if (bar.current) {
        gsap.to(bar.current, { yPercent: 0, duration: 0.45, ease: "power3.out", overwrite: "auto" });
      }
      overlay.current.style.pointerEvents = "auto";
      tl.current.play();
      document.body.style.overflow = "hidden";
    } else {
      tl.current.reverse();
      document.body.style.overflow = "";
    }
  }, [open]);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const active = (href) => {
    if (href === "/#top") return pathname === "/";
    if (href === "/events") return pathname.startsWith("/events");
    if (href.startsWith("/#")) return false;
    return pathname === href;
  };

  const desk = nav.filter((item) => item.label !== "Home");

  return (
    <>
      <header
        ref={bar}
        className={`fixed inset-x-0 top-0 z-[70] border-b transition-[background-color,border-color] duration-500 ${
          open ? "border-transparent bg-transparent" : "border-bone/10 bg-ink/95"
        }`}
      >
        <div className="mx-auto flex max-w-[1680px] items-center justify-between px-5 py-4 md:px-10 md:py-5">
          <Link href="/#top" className="flex items-center gap-3" aria-label={company.name}>
            <Image
              src="/brands/agt-logo-blue.png"
              alt=""
              width={38}
              height={56}
              className="h-10 w-auto md:h-12"
              priority
            />
            <span className="hidden leading-[1.05] sm:block">
              <span className="block font-display text-[18px] tracking-[0.02em] text-steel-600 md:text-[18px]">
                AMBIKA GLOBAL
              </span>
              <span className="block font-mono text-[14px] font-medium tracking-[0.18em] text-steel-600">
                TRADERS · EST. 2021
              </span>
            </span>
          </Link>

          <nav className={`${open ? "hidden" : "hidden lg:flex"} min-w-0 items-center gap-x-3 xl:gap-x-7`}>
            {desk.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className={`link-sweep shrink-0 font-mono text-[14px] font-semibold uppercase tracking-[0.08em] transition-colors hover:text-bone xl:text-[14px] xl:tracking-[0.12em] ${
                  active(n.href) ? "text-bone" : "text-bone-600"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/contact#enquiry" className="btn btn-ghost hidden shrink-0 !px-6 !py-3 md:inline-flex">
              Get a Quote
            </Link>

            <button
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-colors hover:border-steel ${
                open ? "border-bone/50 bg-ink/50" : "border-bone/20"
              }`}
            >
              <span className="relative block h-3 w-5">
                <span className="absolute left-0 top-0 block h-px w-full bg-bone" />
                <span className="absolute left-0 top-full block h-px w-3/5 bg-bone" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ---------- Full-screen overlay menu ---------- */}
      <div
        ref={overlay}
        className="pointer-events-none fixed inset-0 z-[60]"
        aria-hidden={!open}
      >
        <div className="ov-bg absolute inset-0 bg-ink-800 [clip-path:inset(0_0_100%_0)]">
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage: "url(/img/texture-concrete.webp)",
              backgroundSize: "cover",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-steel/10 via-transparent to-transparent" />

          <div className="relative mx-auto flex h-full max-w-[1680px] flex-col justify-between px-5 pb-8 pt-24 md:px-10 md:pt-36">
            <nav className="flex min-h-0 flex-col overflow-y-auto">
              {nav.map((n, i) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  aria-current={active(n.href) ? "page" : undefined}
                  className="ov-link group block overflow-hidden py-3 md:py-1.5"
                >
                  <span
                    className={`display flex min-w-0 items-baseline gap-4 py-1 text-[1.45rem] leading-[1.25] transition-colors duration-300 group-hover:text-steel-400 sm:text-[2rem] md:gap-4 md:py-0 md:text-[clamp(2.4rem,3.1vw,3.75rem)] md:leading-[1.05] ${
                      active(n.href) ? "text-steel-400" : "text-bone"
                    }`}
                  >
                    <em className="font-mono text-[14px] not-italic tracking-[0.25em] text-bone-500 md:text-[14px]">
                      0{i + 1}
                    </em>
                    {n.label}
                  </span>
                </Link>
              ))}
            </nav>

            <div className="grid gap-8 border-t border-bone/10 pt-7 md:grid-cols-2">
              <div className="ov-meta">
                <p className="eyebrow mb-3">Yard</p>
                <p className="text-sm leading-relaxed text-bone-600">
                  {company.address.line1}
                  <br />
                  {company.address.line2}
                </p>
              </div>
              <div className="ov-meta">
                <p className="eyebrow mb-3">Talk to us</p>
                <a
                  href={`tel:${company.phones[0].replace(/\s/g, "")}`}
                  className="link-sweep block text-sm text-bone"
                >
                  {company.phones[0]}
                </a>
                <a
                  href={`mailto:${company.email}`}
                  className="link-sweep mt-1 block text-sm text-bone-600"
                >
                  {company.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
