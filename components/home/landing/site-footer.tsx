"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const COLUMNS = [
  {
    title: "Match night",
    links: [
      { label: "Fixtures", href: "/fixtures" },
      { label: "League table", href: "/fixtures/league-table" },
      { label: "Schedule", href: "/fixtures/schedule" },
    ],
  },
  {
    title: "The team",
    links: [
      { label: "Players", href: "/players" },
      { label: "Fines", href: "/fines" },
      { label: "Reports", href: "/reports" },
    ],
  },
  {
    title: "Club",
    links: [
      { label: "Team settings", href: "/settings/team-settings" },
      { label: "Seasons", href: "/settings/seasons" },
      { label: "Locations", href: "/settings/locations" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer data-nav-theme="dark" className="relative overflow-hidden border-t border-white/10 bg-zinc-950 text-white">
      <div className="mx-auto max-w-6xl px-5 pt-16 sm:px-8 sm:pt-24">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-green-400 sm:text-xs">● Game on</p>
            <p className="mt-4 max-w-xs text-2xl font-black leading-tight tracking-tight sm:text-3xl">
              Every dart, every fine, every fixture. <span className="text-zinc-500">On one board.</span>
            </p>
          </div>
          {/* Three link columns side by side on phones; join the main grid on desktop. */}
          <div className="grid grid-cols-3 gap-4 md:contents">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center text-sm text-zinc-300 transition-colors hover:text-white"
                    >
                      <span className="h-px w-0 bg-green-400 transition-all duration-300 group-hover:mr-2 group-hover:w-3" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          </div>
        </div>
      </div>

      {/* Oversized wordmark bleeding off the bottom edge */}
      <motion.p
        aria-hidden="true"
        initial={{ y: "35%", opacity: 0 }}
        whileInView={{ y: "0%", opacity: 1 }}
        viewport={{ once: true, margin: "-10%" }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none mt-12 select-none text-center text-[30vw] font-black leading-[0.75] tracking-[-0.07em] text-outline [--outline-color:rgb(255_255_255/0.14)] [--outline-width:1px] md:text-[24vw]"
      >
        SGOR<span className="text-green-500/20 [-webkit-text-stroke:0px]">+</span>
      </motion.p>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© {new Date().getFullYear()} SGOR+</span>
          <span>Aim higher.</span>
        </div>
      </div>
    </footer>
  );
}
