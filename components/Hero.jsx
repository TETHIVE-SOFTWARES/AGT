"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { initGsap } from "@/lib/anim";
import { blurFor } from "@/lib/blur";
import { company, heroSlides } from "@/lib/data";
import Ticker from "@/components/Ticker";

export default function Hero({ ready }) {
  const root = useRef(null);
  const cam = useRef(null);

  /* Intro: the shutter opens, the lens finds focus */
  useEffect(() => {
    if (!ready) return;
    const { gsap } = initGsap();
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        // Shutter
        .fromTo(
          ".letterbox",
          { height: "52vh" },
          { height: "0vh", duration: 1.6, ease: "power4.inOut" },
          0
        )
        // Lines arrive out of depth rather than sliding up behind a mask —
        // a mask crop reads as the text being cut in half mid-scroll.
        .fromTo(
          "[data-slide='0'] .h-line > span",
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.1, stagger: 0.12 },
          0.5
        )
        .fromTo(
          "[data-slide='0'] .h-fade",
          { opacity: 0, y: 24, filter: "blur(8px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.95, stagger: 0.08 },
          "-=1.05"
        )
        .fromTo(
          ".hero-chrome",
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.8, stagger: 0.07 },
          "-=0.75"
        )
        .fromTo(
          ".hero-atmos",
          { opacity: 0 },
          { opacity: 1, duration: 2.4, ease: "power2.out" },
          0.6
        );
    }, root);
    return () => ctx.revert();
  }, [ready]);

  /* Camera: pointer parallax on the outer rig, handheld float on the inner one */
  useEffect(() => {
    const { gsap } = initGsap();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Never quite still — the shot is handheld
    const float = gsap.to(".hero-handheld", {
      x: "random(-6, 6)",
      y: "random(-4, 4)",
      duration: 8,
      ease: "sine.inOut",
      repeat: -1,
      repeatRefresh: true,
    });

    if (window.matchMedia("(hover: none)").matches) return () => float.kill();

    const xTo = gsap.quickTo(cam.current, "x", { duration: 1.2, ease: "power3" });
    const yTo = gsap.quickTo(cam.current, "y", { duration: 1.2, ease: "power3" });

    const move = (e) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      xTo(dx * -30);
      yTo(dy * -20);
    };

    window.addEventListener("mousemove", move);
    return () => {
      window.removeEventListener("mousemove", move);
      float.kill();
    };
  }, []);

  /* Pinned scroll sequence */
  useEffect(() => {
    const { gsap, ScrollTrigger } = initGsap();
    const n = heroSlides.length;

    const ctx = gsap.context(() => {
      const show = (progress, withZoom) => {
        const p = Math.min(0.9999, Math.max(0, progress));
        const current = Math.min(n - 1, Math.floor(p * n));
        const local = Math.min(1, Math.max(0, (p - current / n) * n));
        // Hold the natural frame for a beat, then ease the zoom in.
        const zoomT = withZoom ? Math.max(0, (local - 0.28) / 0.72) : 0;
        // Keep zoom gentle — hard crops on ~1k sources read soft when scaled up.
        const zoom = 1 + zoomT * 0.04;

        for (let s = 0; s < n; s++) {
          const on = s === current;
          // Visibility only on the slide shell — avoid fighting child opacity/intro tweens.
          gsap.set(`[data-slide='${s}']`, {
            autoAlpha: on ? 1 : 0,
            visibility: on ? "visible" : "hidden",
            pointerEvents: on ? "auto" : "none",
          });
          gsap.set(`.hero-img-${s}`, {
            autoAlpha: on ? 1 : 0,
            visibility: on ? "visible" : "hidden",
            scale: on ? zoom : 1,
          });
        }
      };

      show(0, false);

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const trigger = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: `+=${n * 65}%`,
          pin: true,
          scrub: 0.55,
          anticipatePin: 1,
          onRefresh: (self) => show(self.progress, true),
          onUpdate: (self) => show(self.progress, true),
        });

        return () => trigger.kill();
      });

      return () => mm.revert();
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section id="top" ref={root} className="relative h-screen w-full overflow-hidden bg-ink">
      {/* ---------- Background stack, on a drifting camera ---------- */}
      <div ref={cam} className="absolute inset-0 will-change-transform">
        <div className="hero-handheld absolute inset-0 will-change-transform">
          {heroSlides.map((s, i) => (
            <div
              key={s.img}
              className={`hero-img-${i} absolute inset-0 origin-center will-change-transform`}
              style={i === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
              aria-hidden={i !== 0}
            >
              <Image
                src={s.img}
                alt=""
                fill
                priority={i === 0}
                sizes="100vw"
                quality={95}
                placeholder={blurFor(s.img) ? "blur" : "empty"}
                blurDataURL={blurFor(s.img)}
                className="object-cover"
              />
            </div>
          ))}

        </div>
      </div>

      {/* ---------- Atmosphere: rays, flare, haze ---------- */}
      <div className="hero-atmos pointer-events-none absolute inset-0 opacity-0">
        <div className="rays" />

        {/* Anamorphic flare, hung off the light source in the frame */}
        <div className="flare flare-core" style={{ top: "16%", right: "18%" }} />
        <div className="flare flare-streak" style={{ top: "26%", right: "-6%" }} />
      </div>

      {/* ---------- Shutter ---------- */}
      <div className="letterbox letterbox-t h-0" />
      <div className="letterbox letterbox-b h-0" />

      {/* ---------- Headline stack ---------- */}
      <div className="photo-type relative z-10 mx-auto flex h-full max-w-[1680px] flex-col justify-end px-5 pb-28 md:px-10 md:pb-44">
        <div className="relative isolate">
          {heroSlides.map((s, i) => (
            <div
              key={s.line1}
              data-slide={i}
              className={i === 0 ? "relative" : "absolute inset-x-0 bottom-0"}
              style={i === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
              aria-hidden={i !== 0}
            >
              <p className="h-fade mb-5 font-mono text-[14px] font-bold uppercase tracking-[0.2em] text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.55)] md:mb-7 md:text-[16px] md:tracking-[0.22em]">
                {s.kicker}
              </p>

              <h1 className="display text-bone">
                <span className="h-line block text-[clamp(2.15rem,10vw,3.25rem)] leading-[1.05] md:text-[6.1vw]">
                  <span className="sweep block drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">{s.line1}</span>
                </span>
                <span className="h-line block text-[clamp(2.15rem,10vw,3.25rem)] leading-[1.05] md:text-[6.1vw]">
                  <span className="sweep block text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)]">
                    {s.line2}
                  </span>
                </span>
              </h1>

              <p className="h-fade mt-6 max-w-[48ch] text-[19px] font-semibold leading-relaxed text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.55)] md:mt-8 md:text-[21px] md:leading-[1.55]">
                {s.sub}
              </p>
            </div>
          ))}
        </div>

        {/* ---------- Bottom chrome ---------- */}
        <div className="hero-chrome mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center md:mt-12">
          <a href="/products" className="btn btn-white w-full justify-center sm:w-auto">
            View the catalogue
          </a>
          <a href="/contact#enquiry" className="btn btn-white w-full justify-center sm:w-auto">
            Get a quote
          </a>
        </div>
      </div>

      {/* The ticker strip sits on the first screen, not after the pinned sequence. */}
      <div className="absolute inset-x-0 bottom-0 z-20">
        <Ticker />
      </div>
    </section>
  );
}
