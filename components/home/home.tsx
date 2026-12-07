"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Instagram } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { TeamHomepageData } from "@/server/actions/get-team-homepage-data";
import { HomeTeamSnapshot } from "@/server/actions/get-home-team-snapshot";
import LandingHero from "./landing/hero";
import ScoreCountdown from "./landing/score-countdown";
import Marquee from "./landing/marquee";
import FeatureRail from "./landing/feature-rail";
import SiteFooter from "./landing/site-footer";
import { UpcomingFixtures } from "./upcoming-fixtures";
import { LeagueSnapshot } from "./league-snapshot";

type HomeProps = {
  userName?: string | null;
  userImageUrl?: string | null;
  linkedPlayer?: { id: number; name: string; imgUrl: string | null } | null;
  teamData?: TeamHomepageData | null;
  snapshot?: HomeTeamSnapshot | null;
};

export function Home({ userName, userImageUrl, linkedPlayer, teamData, snapshot }: HomeProps) {
  const teamName = teamData?.name ?? "SGOR+";
  const teamLogo = teamData?.logoUrl ?? null;
  const teamDescription = teamData?.description ?? null;
  const teamInstagram = teamData?.instagramUrl ?? null;
  const photos = teamData?.photos ?? [];
  const sponsors = teamData?.sponsors ?? [];

  const hasSnapshot =
    !!snapshot && (snapshot.upcomingFixtures.length > 0 || (snapshot.league?.rows.length ?? 0) > 0);

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Landing: 3D board hero → 501 countdown → ticker → feature rail.
          data-nav-theme="dark" tells the nav to switch to its dark styling here. */}
      <div data-nav-theme="dark">
      <LandingHero
        primaryHref="/fixtures"
        primaryLabel={userName ? "View fixtures" : "Get started"}
        secondaryHref={linkedPlayer ? `/player/${linkedPlayer.id}` : "#features"}
        secondaryLabel={linkedPlayer ? "My profile" : "Explore features"}
      />
      <ScoreCountdown />
      <Marquee />
      <FeatureRail />
      </div>

      {/* Your board — same dark treatment as the landing. `dark` re-themes the
          cards/tokens inside; data-nav-theme keeps the nav dark over it. */}
      {(teamData || userName || hasSnapshot) && (
      <section data-nav-theme="dark" className="dark border-t border-white/10 bg-zinc-950 text-foreground">
      {/* Title and board share one column so the board runs the length of the title. */}
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-green-400 sm:text-xs">● Your board</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl sm:tracking-[-0.035em]">
            Match night, <span className="text-zinc-500">at a glance.</span>
          </h2>
        </div>

        <div className="mt-10 grid gap-10">
      {/* Team details — shown when logged in */}
      {(teamData || userName) && (
      <div className="space-y-4">

          {/* Team card — shown when logged in with an active team */}
          {teamData && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.25 }}
              className="rounded-3xl border border-white/10 bg-white/[0.03] text-left overflow-hidden"
            >
              {/* Team identity row */}
              <div className="px-5 py-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-green-400 mb-3">Your team</p>
                <div className="flex items-center gap-3">
                  {teamLogo ? (
                    <Image src={teamLogo} alt={teamName} width={44} height={44} unoptimized className="h-11 w-11 rounded-full object-contain border bg-background shrink-0" />
                  ) : (
                    <div className="h-11 w-11 rounded-full border bg-background flex items-center justify-center text-sm font-semibold shrink-0">
                      {teamName[0]}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-base leading-tight">{teamName}</p>
                    {teamDescription && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{teamDescription}</p>
                    )}
                  </div>
                </div>
                {teamInstagram && (
                  <a
                    href={teamInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary transition-colors"
                  >
                    <Instagram className="h-4 w-4" /> Instagram
                  </a>
                )}
              </div>

              {/* Photos */}
              {photos.length > 0 && (
                <div className="border-t grid grid-cols-2 sm:grid-cols-4 gap-2 p-3">
                  {photos.map((photo) => (
                    <div key={photo.id} className="relative aspect-square overflow-hidden rounded-lg">
                      <Image
                        src={photo.url}
                        alt={photo.caption ?? "Team photo"}
                        fill
                        unoptimized
                        className="object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Sponsors */}
              {sponsors.length > 0 && (
                <div className="border-t px-5 py-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-green-400 mb-3">Your Team Sponsors</p>
                  <div className="flex flex-wrap justify-center gap-3">
                    {sponsors.map((sponsor) => {
                      const inner = (
                        <div className="w-36 flex flex-col items-center gap-2 rounded-lg border bg-background px-3 py-3 hover:border-primary transition-colors">
                          {sponsor.logoUrl ? (
                            <div className="relative h-10 w-full">
                              <Image src={sponsor.logoUrl} alt={sponsor.name} fill unoptimized className="object-contain" />
                            </div>
                          ) : null}
                          <span className="text-xs font-medium text-center leading-tight">{sponsor.name}</span>
                        </div>
                      );
                      return sponsor.websiteUrl ? (
                        <a key={sponsor.id} href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer">{inner}</a>
                      ) : (
                        <div key={sponsor.id}>{inner}</div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Your profile — sits inside the team box */}
              {userName && (
                <div className="border-t px-5 py-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-green-400 mb-3">Your profile</p>
                  <div className="flex items-center gap-3">
                    {(linkedPlayer?.imgUrl ?? userImageUrl) && (
                      <Image
                        src={(linkedPlayer?.imgUrl ?? userImageUrl)!}
                        alt={userName}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-11 w-11 rounded-full object-cover border shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{userName}</p>
                      {linkedPlayer ? (
                        <p className="text-xs text-muted-foreground truncate">Linked to {linkedPlayer.name}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">No player linked</p>
                      )}
                    </div>
                    <ProfileCTA href={linkedPlayer ? `/player/${linkedPlayer.id}` : "/players"}>
                      {linkedPlayer ? "View Profile" : "Link Player"}
                    </ProfileCTA>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Logged-in user profile card — standalone fallback when there's no team box */}
          {userName && !teamData && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-6"
            >
              <Card className="text-left">
                <CardContent className="flex items-center gap-4 p-4">
                  {(linkedPlayer?.imgUrl ?? userImageUrl) && (
                    <Image
                      src={(linkedPlayer?.imgUrl ?? userImageUrl)!}
                      alt={userName}
                      width={48}
                      height={48}
                      unoptimized
                      className="h-12 w-12 rounded-full object-cover border"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{userName}</p>
                    {linkedPlayer ? (
                      <p className="text-xs text-muted-foreground truncate">Linked to {linkedPlayer.name}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">No player linked</p>
                    )}
                  </div>
                  <ProfileCTA href={linkedPlayer ? `/player/${linkedPlayer.id}` : "/players"}>
                    {linkedPlayer ? "View Profile" : "Link Player"}
                  </ProfileCTA>
                </CardContent>
              </Card>
            </motion.div>
          )}
      </div>
      )}

      {/* Season snapshot: upcoming fixtures + league table */}
      {hasSnapshot && (
        <div className="space-y-12">
          {snapshot!.upcomingFixtures.length > 0 && (
            <UpcomingFixtures fixtures={snapshot!.upcomingFixtures} />
          )}
          {snapshot!.league && snapshot!.league.rows.length > 0 && (
            <LeagueSnapshot league={snapshot!.league} />
          )}
        </div>
      )}
        </div>
      </div>
      </section>
      )}

      <SiteFooter />
    </div>
  );
}

// A profile CTA wrapped in a slowly-rotating conic-gradient border to draw the eye.
function ProfileCTA({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group relative inline-flex shrink-0 overflow-hidden rounded-md p-[1.5px] focus:outline-none focus:ring-2 focus:ring-primary/50 border-[0.05px] border-primary"
    >
      <span
        className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite]"
        style={{
          background:
            "conic-gradient(from 90deg at 50% 50%, transparent 0deg, var(--primary) 140deg, transparent 220deg)",
        }}
      />
      <span className="inline-flex items-center justify-center rounded-[5px] bg-background px-3.5 py-1.5 text-xs font-semibold backdrop-blur-3xl transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        {children}
      </span>
    </Link>
  );
}
