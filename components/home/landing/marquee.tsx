"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PHRASES = ["One hundred and eighty", "Game shot", "Bullseye", "Double top", "Shanghai", "Madhouse", "Ton eighty"];

function Row({ outline, reverse }: { outline?: boolean; reverse?: boolean }) {
  // Two copies side by side so a -50% shift loops seamlessly.
  const items = [...PHRASES, ...PHRASES];
  return (
    <div data-row data-reverse={reverse ? "true" : undefined} className="flex w-max whitespace-nowrap will-change-transform">
      {items.map((phrase, i) => (
        <span key={i} className="flex items-center">
          <span
            className={`px-6 text-6xl font-black uppercase tracking-tight sm:text-8xl ${
              outline ? "text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.35)]" : "text-white"
            }`}
          >
            {phrase}
          </span>
          <span className="text-4xl text-green-500 sm:text-6xl">✦</span>
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const rows = gsap.utils.toArray<HTMLElement>("[data-row]");
        const loops = rows.map((row) => {
          const reverse = row.dataset.reverse === "true";
          return gsap.fromTo(
            row,
            { xPercent: reverse ? -50 : 0 },
            { xPercent: reverse ? 0 : -50, duration: 38, ease: "none", repeat: -1 },
          );
        });

        // Scroll speed nudges the loops and leans the type into the motion.
        const skew = gsap.quickTo(rows, "skewX", { duration: 0.4, ease: "power3" });
        ScrollTrigger.create({
          trigger: ref.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const v = self.getVelocity();
            skew(gsap.utils.clamp(-12, 12, v / -250));
            loops.forEach((l) => gsap.to(l, { timeScale: 1 + Math.min(Math.abs(v) / 400, 4), duration: 0.2, overwrite: true }));
          },
          onLeave: () => skew(0),
        });
        const settle = () => loops.forEach((l) => gsap.to(l, { timeScale: 1, duration: 0.8 }));
        ScrollTrigger.addEventListener("scrollEnd", settle);
        return () => ScrollTrigger.removeEventListener("scrollEnd", settle);
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} aria-hidden="true" className="overflow-hidden border-y border-white/10 bg-zinc-950 py-10 sm:py-14">
      <div className="space-y-2">
        <Row />
        <Row outline reverse />
      </div>
    </section>
  );
}
