"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// 501 → 321 → 141 → 0: two maximums and a 141 checkout, one feature per visit.
const VISITS = [
  {
    remaining: 321,
    scored: "180",
    darts: ["T20", "T20", "T20"],
    title: "Live scoring",
    copy: "Every dart, every leg — scored on a phone and streamed straight to the big screen as it lands.",
  },
  {
    remaining: 141,
    scored: "180",
    darts: ["T20", "T20", "T20"],
    title: "Fines that keep score",
    copy: "Low scores and missed doubles logged as they happen. Everyone sees what they owe — and settles up in-app.",
  },
  {
    remaining: 0,
    scored: "141",
    darts: ["T20", "T19", "D12"],
    title: "League tables, live",
    copy: "Results roll straight into the standings, fixtures and season reports. No spreadsheets. Game shot.",
  },
];

export default function ScoreCountdown() {
  const sectionRef = useRef<HTMLElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const visits = gsap.utils.toArray<HTMLElement>("[data-visit]");
        const score = { v: 501 };
        const writeScore = () => {
          if (numberRef.current) numberRef.current.textContent = String(Math.round(score.v));
        };

        gsap.set(visits, { autoAlpha: 0, y: 40 });
        gsap.set("[data-gameshot]", { autoAlpha: 0, scale: 0.6 });
        gsap.set("[data-progress]", { scaleX: 0 });
        writeScore();

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "+=320%",
            pin: "[data-pin]",
            scrub: 0.7,
          },
        });

        VISITS.forEach((visit, i) => {
          const el = visits[i];
          const prev = visits[i - 1];
          const at = i;
          if (prev) tl.to(prev, { autoAlpha: 0, y: -40, duration: 0.25 }, at);
          tl.to(el, { autoAlpha: 1, y: 0, duration: 0.3 }, at + 0.05)
            .fromTo(
              el.querySelectorAll("[data-dart]"),
              { autoAlpha: 0, x: 60, rotate: -12 },
              { autoAlpha: 1, x: 0, rotate: 0, stagger: 0.08, duration: 0.25, ease: "back.out(2)" },
              at + 0.1,
            )
            .to(score, { v: visit.remaining, duration: 0.5, ease: "power2.inOut", onUpdate: writeScore }, at + 0.2)
            .to("[data-progress]", { scaleX: (i + 1) / VISITS.length, duration: 0.5 }, at + 0.2);
        });

        tl.to(numberRef.current, { color: "#22c55e", duration: 0.2 }, VISITS.length - 0.3).to(
          "[data-gameshot]",
          { autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(1.7)" },
          VISITS.length - 0.25,
        ).to({}, { duration: 0.4 }); // hold on "game shot" before unpinning
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative bg-zinc-950 text-white">
      <div data-pin className="relative flex min-h-[100svh] items-center overflow-hidden">
        {/* Oche line */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[18%] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-zinc-500 sm:text-xs">Remaining</p>
            <div className="relative">
              <span
                ref={numberRef}
                className="block text-[34vw] font-black leading-[0.8] tracking-[-0.07em] tabular-nums md:text-[17rem] lg:text-[20rem]"
              >
                501
              </span>
              <span
                data-gameshot
                className="absolute left-1 top-1/2 -translate-y-1/2 -rotate-6 rounded-xl border-4 border-green-500 bg-zinc-950/80 px-4 py-2 text-3xl font-black uppercase tracking-tight text-green-500 shadow-[0_0_60px_rgba(34,197,94,0.35)] backdrop-blur sm:text-5xl"
              >
                Game shot!
              </span>
            </div>
            <div className="mt-6 h-1 w-full max-w-md overflow-hidden rounded-full bg-white/10">
              <div data-progress className="h-full origin-left rounded-full bg-green-500" />
            </div>
          </div>

          {/* Visits stack in place when animated; list normally otherwise. */}
          <div className="relative grid [grid-template-areas:'stack'] max-md:min-h-[260px]">
            {VISITS.map((visit, i) => (
              <article
                key={i}
                data-visit
                className={`[grid-area:stack] space-y-4 motion-reduce:[grid-area:auto] motion-reduce:mb-10 ${i > 0 ? "motion-safe:invisible" : ""}`}
              >
                <div className="flex items-baseline gap-3">
                  <span className="text-6xl font-black tracking-tight text-green-500 sm:text-7xl">{visit.scored}</span>
                  <span className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-500">Visit {i + 1}</span>
                </div>
                <div className="flex gap-2">
                  {visit.darts.map((d, k) => (
                    <span
                      key={k}
                      data-dart
                      className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-sm font-bold text-zinc-200"
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <h3 className="text-3xl font-black tracking-tight sm:text-4xl">{visit.title}</h3>
                <p className="max-w-sm text-base leading-relaxed text-zinc-400">{visit.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
