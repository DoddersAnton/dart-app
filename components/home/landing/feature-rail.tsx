"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, BarChart3, CalendarDays, Coins, Swords, Trophy, Users } from "lucide-react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FEATURES = [
  { title: "Matches", copy: "Fixtures, results and a dart-by-dart tracker for every leg.", href: "/fixtures", icon: Swords, accent: "from-green-500/30" },
  { title: "Fines", copy: "Log fines in seconds, see who owes what, settle up online.", href: "/fines", icon: Coins, accent: "from-amber-500/30" },
  { title: "Players", copy: "Profiles, averages, form and every checkout on record.", href: "/players", icon: Users, accent: "from-sky-500/30" },
  { title: "League", copy: "Standings that update the moment a week is submitted.", href: "/fixtures/league-table", icon: Trophy, accent: "from-violet-500/30" },
  { title: "Schedule", copy: "Build the season, set the singles draw, run match night.", href: "/fixtures/schedule", icon: CalendarDays, accent: "from-rose-500/30" },
  { title: "Reports", copy: "Season stats the captain actually wants to read.", href: "/reports", icon: BarChart3, accent: "from-cyan-500/30" },
];

export default function FeatureRail() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      // Desktop: pin and scroll the rail sideways. Touch/mobile keeps native swiping.
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const track = trackRef.current!;
        const distance = () => track.scrollWidth - window.innerWidth;
        gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="features" className="relative overflow-hidden bg-zinc-950 text-white">
      <div className="flex min-h-[100svh] flex-col justify-center py-16">
        <div className="mx-auto mb-10 w-full max-w-7xl px-5 sm:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-green-400 sm:text-xs">Everything on one board</p>
          <h2 className="mt-3 max-w-2xl text-4xl font-black tracking-tight sm:text-6xl">
            Built for match night. <span className="text-zinc-500">And every night after.</span>
          </h2>
        </div>

        <div
          ref={trackRef}
          className="flex gap-5 px-5 max-md:snap-x max-md:snap-mandatory max-md:overflow-x-auto max-md:pb-4 sm:px-8 md:w-max md:pr-[20vw]"
        >
          {FEATURES.map(({ title, copy, href, icon: Icon, accent }, i) => (
            <motion.div
              key={title}
              whileHover={{ y: -8 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="max-md:snap-start"
            >
              <Link
                href={href}
                className={`group relative flex h-[380px] w-[78vw] flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${accent} to-zinc-900/40 p-7 sm:w-[340px] md:h-[440px] md:w-[400px]`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-sm text-zinc-500">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                    <Icon className="h-6 w-6" />
                  </span>
                </div>
                <div>
                  <h3 className="text-5xl font-black tracking-tight md:text-6xl">{title}</h3>
                  <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-zinc-300">{copy}</p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-green-400">
                    Open <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
                {/* Ghost board rings */}
                <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full border-[18px] border-white/[0.04] transition-transform duration-700 group-hover:scale-110" />
                <div className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full border-[14px] border-white/[0.05] transition-transform duration-700 group-hover:scale-110" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
