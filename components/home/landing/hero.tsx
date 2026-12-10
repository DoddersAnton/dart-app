"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight } from "lucide-react";
import { OutlineText } from "./outline-text";

// Three.js is heavy and browser-only — load the scene after first paint.
const DartboardScene = dynamic(() => import("./dartboard-scene"), { ssr: false });

const HEADLINE = "SGOR+".split("");

export default function LandingHero({
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
}) {
  const reduce = useReducedMotion();
  // Letters land just after the dart hits the board (~1.6s).
  const baseDelay = reduce ? 0 : 1.45;

  return (
    <section
      id="landing-hero"
      className="relative h-[100svh] min-h-[560px] overflow-hidden bg-zinc-950 text-white"
    >
      {/* Spotlight glow behind the board; also the fallback before WebGL loads. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,rgba(34,197,94,0.18),transparent_55%),radial-gradient(ellipse_at_20%_80%,rgba(200,16,46,0.12),transparent_50%)]" />
      <DartboardScene scrollTrigger="#landing-hero" />
      {/* Film grain + vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.75))]" />

      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-14 pt-(--nav-height) sm:px-8 md:justify-center md:pb-0">
        <motion.p
          data-hero-copy
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: baseDelay - 0.3, duration: 0.6 }}
          className="mb-4 font-mono text-[11px] uppercase tracking-[0.35em] text-green-400 sm:text-xs"
        >
          ● The darts team platform
        </motion.p>

        <h1 aria-label="SGOR+" className="flex overflow-hidden text-[26vw] font-black leading-[0.82] tracking-[-0.06em] md:text-[11rem] lg:text-[13rem]">
          {HEADLINE.map((char, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={reduce ? false : { y: "105%", rotate: 8 }}
              animate={{ y: "0%", rotate: 0 }}
              transition={{ delay: baseDelay + i * 0.07, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className={`inline-block ${char === "+" ? "text-green-500" : ""}`}
            >
              {char}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: baseDelay + 0.5, duration: 0.7 }}
          className="mt-2 text-3xl font-black uppercase tracking-tight sm:text-5xl"
        >
          <OutlineText text="AIM HIGHER." />
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: baseDelay + 0.65, duration: 0.7 }}
          className="mt-5 max-w-md text-sm leading-relaxed text-zinc-300 sm:text-base"
        >
          Live scoring, fines, fixtures and league tables — everything your darts team needs, on one board.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: baseDelay + 0.8, duration: 0.7 }}
          className="mt-8 flex flex-wrap items-center gap-3"
        >
          <Link
            href={primaryHref}
            className="group inline-flex items-center gap-2 rounded-full bg-green-500 px-6 py-3 text-sm font-bold text-zinc-950 transition-all hover:bg-green-400 hover:shadow-[0_0_40px_rgba(34,197,94,0.45)]"
          >
            {primaryLabel}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href={secondaryHref}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:border-white/60 hover:bg-white/5"
          >
            {secondaryLabel}
          </Link>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: baseDelay + 1.2 }}
        className="absolute bottom-6 right-6 z-10 hidden items-center gap-3 font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-400 md:flex"
      >
        Scroll
        <span className="relative h-10 w-px overflow-hidden bg-white/15">
          <motion.span
            className="absolute left-0 top-0 h-4 w-px bg-green-400"
            animate={reduce ? undefined : { y: [-16, 40] }}
            transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
          />
        </span>
        <ArrowDown className="h-3 w-3" />
      </motion.div>
    </section>
  );
}
