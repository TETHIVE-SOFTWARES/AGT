"use client";

import { useEffect, useRef } from "react";
import { initGsap, splitWords, countUp } from "@/lib/anim";
import { company, stats, values } from "@/lib/data";


export default function About() {
  const root = useRef(null);
  const film = useRef(null);

  /* Keep the About film playing: muted autoplay, looping, no controls */
  useEffect(() => {
    const video = film.current;
    if (!video) return;
    video.muted = true;
    const start = video.play();
    if (start) start.catch(() => {});
  }, []);

  useEffect(() => {
    const { gsap, ScrollTrigger } = initGsap();

    const ctx = gsap.context(() => {
      /* Word-by-word illumination as the paragraph passes the viewport */
      const para = root.current.querySelector("[data-para]");
      const words = splitWords(para);
      /* splitWords flattens markup, so re-apply the accent to the name */
      words.forEach((word) => {
        if (["Ambika", "Global", "Traders"].includes(word.textContent.trim())) {
          word.classList.add("text-steel-400");
        }
      });
      gsap.set(words, { opacity: 0.16 });
      gsap.to(words, {
        opacity: 1,
        ease: "none",
        stagger: 0.5,
        scrollTrigger: {
          trigger: para,
          start: "top 78%",
          end: "bottom 55%",
          scrub: 0.5,
        },
      });

      /* Heading mask reveal */
      gsap.fromTo(
        ".ab-line > span",
        { yPercent: 112 },
        {
          yPercent: 0,
          duration: 1.1,
          ease: "power4.out",
          stagger: 0.09,
          scrollTrigger: { trigger: ".ab-head", start: "top 82%" },
        }
      );

      /* Image parallax + clip reveal */
      gsap.fromTo(
        ".ab-img-inner",
        { scale: 1.35, yPercent: 8 },
        {
          scale: 1,
          yPercent: -8,
          ease: "none",
          scrollTrigger: { trigger: ".ab-img", start: "top bottom", end: "bottom top", scrub: true },
        }
      );
      gsap.fromTo(
        ".ab-img",
        { clipPath: "inset(100% 0% 0% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.4,
          ease: "power4.inOut",
          scrollTrigger: { trigger: ".ab-img", start: "top 85%" },
        }
      );

      /* Stat counters */
      root.current.querySelectorAll("[data-count]").forEach((el) => {
        const to = parseFloat(el.dataset.count);
        ScrollTrigger.create({
          trigger: el,
          start: "top 88%",
          once: true,
          onEnter: () => countUp(gsap, el, to, { duration: 1.8 }),
        });
      });

      /* Supporting paragraphs rise in, one after the other */
      gsap.fromTo(
        ".ab-copy",
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.18,
          scrollTrigger: { trigger: ".ab-copy", start: "top 88%" },
        }
      );

      /* Quote settles in */
      gsap.fromTo(
        ".ab-quote",
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: ".ab-quote", start: "top 92%" },
        }
      );

      /* Value rows slide in */
      gsap.fromTo(
        ".ab-value",
        { opacity: 0, x: -24 },
        {
          opacity: 1,
          x: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.08,
          scrollTrigger: { trigger: ".ab-values", start: "top 80%" },
        }
      );
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={root} className="relative bg-ink py-24 md:py-36">
      <div className="mx-auto max-w-[1680px] px-5 md:px-10">
        {/* ---------- Header ---------- */}
        <div className="ab-head grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-6">Who we are</p>
            <h2 className="display text-[9.4vw] leading-[1.12] text-bone md:text-[3.9vw]">
              <span className="ab-line mask-line">
                <span className="block">Building trust.</span>
              </span>
              <span className="ab-line mask-line">
                <span className="block text-steel-400">Supplying quality.</span>
              </span>
              <span className="ab-line mask-line">
                <span className="block">Strengthening foundations.</span>
              </span>
            </h2>
          </div>

          <div className="lg:col-span-7 lg:pt-16">
            <p
              data-para
              className="text-[20px] font-semibold leading-[1.55] text-bone md:text-[27px] md:leading-[1.45]"
            >
              Established in 2021, Ambika Global Traders is a trusted building materials supplier
              in Nagercoil, offering quality products, competitive pricing, and dependable service.
            </p>

            <div className="mt-8 space-y-5 text-[18px] leading-relaxed text-bone-600">
              <p className="ab-copy">
                From cement, bricks, sand, and steel to essential hardware materials, we bring
                everything under one roof. With strong partnerships with leading authorised dealers
                and reputed brands, we ensure reliable products and a wide range of choices for
                every construction need.
              </p>
              <p className="ab-copy">
                Serving retail and wholesale customers across Nagercoil and surrounding areas, we
                cater to homeowners, contractors, and builders with solutions that make material
                sourcing simple, convenient, and affordable.
              </p>
              <p className="ab-copy">
                Our trusted partnerships, diverse product range, competitive pricing, and
                customer-first approach set us apart. We focus on quality sourcing, transparent
                dealings, and reliable service to make every purchase a seamless experience.
              </p>
            </div>

            <blockquote className="ab-quote mt-10 border-l-2 border-steel pl-6 text-[20px] font-semibold italic leading-relaxed text-bone md:text-[23px]">
              At <span className="text-steel-400">Ambika Global Traders</span>, every project matters, every customer counts, and every
              foundation begins with trust.
            </blockquote>

            <div className="mt-10 flex flex-wrap gap-3">
              <a href="/products" className="btn btn-ghost">
                What we stock
              </a>
              <a href={`tel:${company.phones[0].replace(/\s/g, "")}`} className="btn btn-ghost">
                {company.phones[0]}
              </a>
            </div>
          </div>
        </div>

        {/* ---------- Image + stats ---------- */}
        <div className="mt-20 grid gap-10 md:mt-28 lg:grid-cols-12 lg:gap-14">
          <div className="ab-img graded-wrap relative aspect-[4/5] overflow-hidden lg:col-span-5 lg:aspect-auto lg:min-h-full lg:self-stretch">
            <video
              ref={film}
              className="ab-img-inner absolute inset-0 h-full w-full object-cover"
              src="/video/about-us.mp4"
              poster="/img/about-us-poster.jpg"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Ambika Global Traders yard film"
            />
            <span className="pointer-events-none absolute inset-0 z-[2]">
              <span className="absolute inset-0 border border-bone/15" />
              <span className="absolute left-0 top-0 h-3 w-3 border-l border-t border-steel-300/70" />
              <span className="absolute right-0 top-0 h-3 w-3 border-r border-t border-steel-300/70" />
              <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-steel-300/70" />
              <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-steel-300/70" />
            </span>
            <div className="absolute bottom-0 left-0 z-10 p-6 md:p-8">
              <p className="max-w-[28ch] text-sm leading-relaxed text-white">
                Retail counter and wholesale loading, under one roof since {company.since}.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-px overflow-hidden border border-bone/10 bg-bone/10">
              {stats.map((s) => (
                <div key={s.label} className="bg-ink p-6 md:p-9">
                  <p className="display text-[10vw] leading-none text-bone md:text-[3.2vw]">
                    {s.plain ? (
                      <span className="text-steel-400">{s.value}</span>
                    ) : (
                      <>
                        <span className="text-steel-400" data-count={s.value}>
                          0
                        </span>
                        <span className="text-steel-400">{s.suffix}</span>
                      </>
                    )}
                  </p>
                  <p className="mt-3 font-mono text-[13px] uppercase leading-snug tracking-[0.08em] text-bone-500 sm:text-[14px] sm:tracking-[0.22em]">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Mission / vision */}
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              <div>
                <p className="eyebrow mb-3">Mission</p>
                <p className="text-[18px] leading-relaxed text-bone-600">
                  Deliver building materials that fit each customer&apos;s build, on time and without surprises.
                </p>
              </div>
              <div>
                <p className="eyebrow mb-3">Vision</p>
                <p className="text-[18px] leading-relaxed text-bone-600">
                  Be the yard builders across Kanyakumari trust for quality materials and honest service.
                </p>
              </div>
            </div>

            {/* Values */}
            <div className="ab-values mt-10 border-t border-bone/10">
              {values.map((v, i) => (
                <div
                  key={v.k}
                  className="ab-value group flex flex-col gap-1 border-b border-bone/10 py-4 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <span className="w-8 shrink-0 font-mono text-[14px] tracking-[0.2em] text-steel">
                    0{i + 1}
                  </span>
                  <span className="w-44 shrink-0 font-display text-base uppercase tracking-wide text-bone">
                    {v.k}
                  </span>
                  <span className="text-sm leading-relaxed text-bone-500">{v.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
