"use client";

import { useEffect, useRef } from "react";
import Media from "@/components/Media";
import { initGsap } from "@/lib/anim";
import { whyPanels } from "@/lib/data";
import Icon from "@/lib/icons";

/**
 * Sticky stacked panels: each one pins, then the next slides over it while the
 * one beneath scales back and dims — the layered transition from the reference clips.
 */
export default function WhyUs() {
  const root = useRef(null);

  useEffect(() => {
    const { gsap } = initGsap();

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const panels = gsap.utils.toArray(".why-panel");
        panels.forEach((panel, i) => {
          if (i >= panels.length - 1) return;
          /* Scale + soft veil only — never drop panel opacity (that punches a black hole
             through the sticky stack while the next card scrolls in). */
          gsap.to(panel.querySelector(".why-inner"), {
            scale: 0.97,
            ease: "none",
            scrollTrigger: {
              trigger: panels[i + 1],
              start: "top bottom",
              end: "top top",
              scrub: true,
            },
          });
          gsap.to(panel.querySelector(".why-veil"), {
            opacity: 0.28,
            ease: "none",
            scrollTrigger: {
              trigger: panels[i + 1],
              start: "top bottom",
              end: "top top",
              scrub: true,
            },
          });
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const panels = gsap.utils.toArray(".why-panel");

        panels.forEach((panel) => {
          /* Content rises as the panel takes the screen */
          gsap.fromTo(
            panel.querySelectorAll(".why-rise"),
            { yPercent: 40, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.9,
              ease: "power3.out",
              stagger: 0.07,
              scrollTrigger: { trigger: panel, start: "top 65%" },
            }
          );

          gsap.fromTo(
            panel.querySelector(".why-media"),
            { scale: 1.25 },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true },
            }
          );

          const strokes = panel.querySelectorAll(".why-icon [pathLength]");
          gsap.to(strokes, {
            strokeDashoffset: 0,
            duration: 1.4,
            ease: "power2.inOut",
            stagger: 0.1,
            scrollTrigger: { trigger: panel, start: "top 60%", once: true },
          });
        });

        return () => {};
      });

      return () => mm.revert();
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section id="why" ref={root} className="on-dark relative bg-ink">
      {/* Intro */}
      <div className="mx-auto max-w-[1680px] px-5 pb-16 pt-24 md:px-10 md:pb-24 md:pt-36">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-6">How it benefits you</p>
            <h2 className="display text-[9.4vw] leading-[1.05] text-bone md:text-[3.9vw]">
              Four reasons
              <br />
              <span className="text-steel-400">contractors stay.</span>
            </h2>
          </div>
          <p className="max-w-[44ch] self-end text-[18px] leading-relaxed text-bone-600 lg:col-span-5">
            A building material supplier is only worth the trust placed in it. These are the four
            promises we are measured against on every single load that leaves the yard.
          </p>
        </div>
      </div>

      {/* Stacked panels */}
      {whyPanels.map((p, i) => (
        <div key={p.n} className="why-panel w-full bg-ink md:sticky md:top-[max(100px,25vh)] md:h-[50vh] md:min-h-[400px]">
          <div className="why-inner relative grid h-auto w-full grid-rows-[minmax(200px,36vh)_auto] overflow-hidden bg-ink md:h-full md:origin-center md:grid-cols-2 md:grid-rows-1">
            <div
              className="why-veil pointer-events-none absolute inset-0 z-20 bg-ink opacity-0"
              aria-hidden
            />
            {/* ---------- Text, on its own surface ---------- */}
            <div
              className={`relative z-10 order-2 flex h-full min-h-0 items-stretch px-5 py-8 md:overflow-y-auto md:overscroll-contain md:px-10 md:py-3 lg:px-12 ${
                i % 2 === 1 ? "md:order-2" : "md:order-1"
              }`}
            >
              <div className="flex w-full max-w-[56ch] flex-col justify-center gap-1 md:min-h-full md:justify-between md:py-0">
                <div>
                  <p className="why-rise display pt-1 text-[min(15vw,11vh)] leading-[0.9] text-bone/10 md:pt-0 md:text-[min(3.4vw,6vh)]">
                    {p.n}
                  </p>
                  <h3 className="why-rise display -mt-[0.12em] flex min-w-0 flex-wrap items-center gap-3 text-[clamp(2.35rem,9vw,3.6rem)] leading-[1.05] text-bone md:gap-4 md:text-[min(2.9vw,5vh)]">
                    <span className="min-w-0">{p.title}</span>
                    <span className="why-icon icon-draw inline-flex shrink-0 text-steel-300">
                      <Icon name={p.icon} size={40} />
                    </span>
                  </h3>
                </div>

                <p className="why-rise mt-5 text-[20px] leading-relaxed text-bone-600 md:mt-0 md:text-[16px] md:leading-[1.5]">
                  {p.desc}
                </p>

                <ul className="why-rise mt-6 space-y-px border-t border-bone/10 md:mt-0">
                  {p.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-center gap-4 border-b border-bone/10 py-4 md:py-2.5"
                    >
                      <span className="h-2 w-2 shrink-0 rotate-45 bg-steel" />
                      <span className="min-w-0 font-mono text-[16px] uppercase leading-snug tracking-[0.06em] text-bone sm:text-[17px] sm:tracking-[0.14em] md:text-[13px]">
                        {pt}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* ---------- Image, slightly inset so it reads smaller ---------- */}
            <div
              className={`relative order-1 overflow-hidden md:p-4 lg:p-5 ${
                i % 2 === 1 ? "md:order-1" : "md:order-2"
              }`}
            >
              <div className="relative h-full min-h-[200px] overflow-hidden md:min-h-0">
                <Media
                  src={p.img}
                  alt={p.title}
                  sizes="(max-width: 768px) 100vw, 45vw"
                  scrim={false}
                  className="why-media absolute inset-0"
                />

                <div className="rays" />
                <div className="flare flare-streak" style={{ top: "34%", left: "-10%" }} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
