import FixtureCard from "@/components/fixtures/fixture-card";
import { getFixture } from "@/server/actions/get-fixture";
import { getFixtureAvailability } from "@/server/actions/get-fixture-availability";
import { getPlayerByUserId } from "@/server/actions/get-player-by-user-id";
import { currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default async function FixturePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: number }>;
  // Filters carried over from the fixtures list (season, tab) — used for the way back.
  searchParams: Promise<{ season?: string; tab?: string }>;
}) {
  const { id } = await params;
  const { season: seasonFilter, tab } = await searchParams;
  const backQuery = new URLSearchParams();
  if (seasonFilter) backQuery.set("season", seasonFilter);
  if (tab) backQuery.set("tab", tab);
  const backHref = backQuery.size > 0 ? `/fixtures?${backQuery.toString()}` : "/fixtures";
  const user = await currentUser();

  const [match, availability, linkedPlayer] = await Promise.all([
    getFixture(id),
    getFixtureAvailability(Number(id)),
    user ? getPlayerByUserId(user.id) : Promise.resolve(null),
  ]);

  if (match.error || !match.success) {
    return <div className="mt-22 container mx-auto py-12">Match not found</div>;
  }

  const s = match.success;

  const matchDetails = {
    id: s.id,
    homeTeam: s.homeTeam,
    awayTeam: s.awayTeam,
    homeTeamId: s.homeTeamId ?? null,
    awayTeamId: s.awayTeamId ?? null,
    homeTeamScore: s.homeTeamScore,
    awayTeamScore: s.awayTeamScore,
    matchLocation: s.location ?? s.matchLocation,
    locationAddress: s.locationAddress ?? null,
    locationMapsLink: s.locationMapsLink ?? null,
    matchDate: s.matchDate ? s.matchDate.toISOString() : null,
    matchStatus: s.matchStatus,
    season: s.season ?? "",
    league: s.league,
    notes: s.notes ?? null,
    createdAt: s.createdAt ? s.createdAt.toLocaleDateString("en-GB") : "",
  };

  return (
    <div className="w-full px-4 mx-auto max-w-4xl mt-24 space-y-6">
      {/* Breadcrumb back to the (filtered) fixtures list */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground mb-3 min-w-0">
        <Link href={backHref} className="flex items-center gap-1 shrink-0 hover:text-foreground transition-colors">
          <ChevronLeft className="h-4 w-4" /> Fixtures
        </Link>
        {seasonFilter && (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <Link href={backHref} className="shrink-0 hover:text-foreground transition-colors">{seasonFilter}</Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate text-foreground">{s.homeTeam} vs {s.awayTeam}</span>
      </nav>
      <FixtureCard fixtureData={matchDetails} availability={availability} linkedPlayerId={linkedPlayer?.id ?? null} />
    </div>
  );
}
