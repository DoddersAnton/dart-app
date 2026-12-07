"use client";
import {
  FixtureKpiSummary,
  FixtureListSummary,
} from "@/types/fixtures-summary";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Badge } from "../ui/badge";
import {
  Calendar,
  CheckCircle2,
  Clock,
  EyeIcon,
  HouseIcon,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash,
  XCircle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Button } from "../ui/button";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Separator } from "../ui/separator";
import React from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  GamesSummary,
} from "@/server/actions/get-player-games-summary";
import { FixtureAvailabilityDetail } from "@/server/actions/get-fixtures-availability-summary";
import { useTeam } from "@/contexts/team-context";

interface EnhancedFixtureCardProps {
  data: FixtureListSummary[];
  kpis: FixtureKpiSummary[];
  playerGameSummary: GamesSummary[];
  availabilitySummary: FixtureAvailabilityDetail[];
  linkedPlayerId: number | null | undefined;
}

function PlayerStatsList({ summaries }: { summaries: GamesSummary["gameTypesSummaries"] }) {
  if (!summaries) return null;

  return (
    <div className="space-y-6">
      {["Overall", "Singles", "Doubles", "Team Game"].map((type) => {
        const rows = summaries
          .filter((s) => s.gameType === type && s.wins + s.loses > 0)
          .sort((a, b) => (a.rankValue ?? 999) - (b.rankValue ?? 999));

        if (rows.length === 0) return null;

        return (
          <div key={type}>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{type}</p>
            <div className="space-y-2">
              {rows.map((s) => (
                <div key={s.playerId} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-5 shrink-0 text-right">#{s.rankValue}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {s.playerName}{s.nickname ? ` (${s.nickname})` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.gamesPlayed ?? (s.wins + s.loses)}P · {s.legsFor ?? 0}F – {s.legsAgainst ?? 0}A
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-muted-foreground">
                      {s.wins}W–{s.loses}L
                      <span className={`ml-1 ${s.wins - s.loses > 0 ? "text-green-600" : s.wins - s.loses < 0 ? "text-red-500" : "text-muted-foreground"}`}>
                        ({s.wins - s.loses > 0 ? "+" : ""}{s.wins - s.loses})
                      </span>
                    </p>
                    <div className="w-20">
                      <WinBar wins={s.wins} losses={s.loses} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function seasonPlayerListItem({
  data,
  key,
}: {
  data: GamesSummary;
  key?: string | number;
}) {
  return (
    <Card key={key}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Season {data.season}</CardTitle>
        <p className="text-xs text-muted-foreground">{data.totalMatches} matches played</p>
      </CardHeader>
      <CardContent>
        <PlayerStatsList summaries={data.gameTypesSummaries} />
      </CardContent>
    </Card>
  );
}

function WinBar({ wins, losses }: { wins: number; losses: number }) {
  const total = wins + losses;
  const pct = total > 0 ? Math.round((wins / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-green-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-muted-foreground shrink-0">{pct}%</span>
    </div>
  );
}

function seasonKpiItem({
  fixtureKpi,
  key,
}: {
  fixtureKpi: FixtureKpiSummary;
  key?: string | number;
}) {
  return (
    <div key={key ?? fixtureKpi.season} className="space-y-4">
      <h2 className="text-lg font-semibold">{fixtureKpi.season}</h2>
      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
       
        <Card>
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">Matches</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{fixtureKpi.totalFixtures}</p>
            <p className="text-xs text-muted-foreground">{fixtureKpi.totalFixtureWins}W – {fixtureKpi.totalFixtureLosses}L</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">Win rate</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{fixtureKpi.totalFixturePercentWin.toFixed(0)}%</p>
            <p className="text-xs text-muted-foreground">{fixtureKpi.totalPoints} pts scored</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">Home</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{fixtureKpi.totalHomeWins}W</p>
            <p className="text-xs text-muted-foreground">{fixtureKpi.totalHomeLosses} losses</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">Away</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{fixtureKpi.totalAwayWins}W</p>
            <p className="text-xs text-muted-foreground">{fixtureKpi.totalAwayLosses} losses</p>
          </CardContent>
        </Card>
      </div>

      {/* Game breakdown */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Game breakdown</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { label: "Singles", wins: fixtureKpi.totalSinglesGameWins, losses: fixtureKpi.totalSinglesGameLosses },
              { label: "Doubles", wins: fixtureKpi.totalDoublesGameWins, losses: fixtureKpi.totalDoublesGameLosses },
              { label: "Team Game", wins: fixtureKpi.totalTeamGameWins, losses: fixtureKpi.totalteamGameLosses },
            ].map(({ label, wins, losses }) => (
              <div key={label}>
                <p className="text-xs text-muted-foreground mb-1">{label}</p>
                <p className="text-lg font-bold">{wins}W – {losses}L</p>
                <WinBar wins={wins} losses={losses} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function fixtureItem({
  fixtureData,
  activeTeamId,
  detailHref,
  key,
}: {
  fixtureData: FixtureListSummary;
  activeTeamId: number | null;
  detailHref: string;
  key?: number;
}) {
  // Derive win/loss from the active team context: check which side the active team is on,
  // then compare scores. Falls back to home-side perspective when no team context is set.
  const isWin = activeTeamId === fixtureData.homeTeamId
    ? fixtureData.homeTeamScore > fixtureData.awayTeamScore
    : activeTeamId === fixtureData.awayTeamId
      ? fixtureData.awayTeamScore > fixtureData.homeTeamScore
      : fixtureData.homeTeamScore > fixtureData.awayTeamScore;
  const isInProgress = fixtureData.matchStatus === "in progress";
  const isCancelled = fixtureData.matchStatus === "cancelled";
  const isScheduled = !isInProgress && !isCancelled && fixtureData.matchStatus === "scheduled";

  return (
    <Card key={key}>
      <CardHeader className="pb-3">
        {/* Meta row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar size={12} />
            <span>{fixtureData.matchDate}</span>
            <span>·</span>
            <HouseIcon size={12} />
            <span>{fixtureData.matchLocation}</span>
          </div>
          <div className="flex items-center gap-1">
            <Link href={detailHref}>
              <Button variant="outline" size="sm" className="h-7 gap-1 text-xs">
                <EyeIcon className="h-3.5 w-3.5" /> View
              </Button>
            </Link>
            <DropdownMenu key={fixtureData.id}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="dark:focus:bg-primary focus:bg-primary/50 cursor-pointer">
                  <Link href={detailHref} className="flex items-center gap-2">
                    <EyeIcon className="h-4 w-4" /> View Match
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem className="dark:focus:bg-yellow-100 focus:bg-yellow-100 cursor-pointer">
                  <Link href={`/fixtures/edit-fixture?id=${fixtureData.id}`} className="flex items-center gap-2">
                    <Pencil className="h-4 w-4" /> Edit Match
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem disabled className="cursor-pointer flex items-center gap-2">
                  <Trash className="h-4 w-4" /> Delete Match
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {isInProgress ? (
              <span className="flex items-center gap-1.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </span>
                <span className="text-xs font-medium text-red-500">In Progress</span>
              </span>
            ) : isCancelled ? (
              isWin
                ? <Badge variant="outline" className="text-green-600 border-green-500">Cancelled (win)</Badge>
                : <Badge variant="outline" className="text-destructive border-destructive">Cancelled (lost)</Badge>
            ) : (
              <Badge
                variant={isScheduled ? "outline" : isWin ? "default" : "destructive"}
                className={isScheduled ? "text-amber-500 border-amber-400" : isWin ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {isScheduled ? "Scheduled" : isWin ? "Win" : "Loss"}
              </Badge>
            )}
          </div>
        </div>

          {/* Teams title */}
        <p className="text-base font-semibold mt-1">{fixtureData.homeTeam} vs {fixtureData.awayTeam}</p>
      </CardHeader>

      {!isScheduled && (
        <CardContent className="pt-0 pb-3">
          <div className="flex items-center justify-center gap-6 py-3 rounded-lg bg-muted/50">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">{fixtureData.homeTeam}</p>
              <p className="text-4xl font-extrabold">{fixtureData.homeTeamScore}</p>
            </div>
            <p className="text-2xl font-light text-muted-foreground">–</p>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">{fixtureData.awayTeam}</p>
              <p className="text-4xl font-extrabold">{fixtureData.awayTeamScore}</p>
            </div>
          </div>
        </CardContent>
      )}

      {!isScheduled && (
        <CardContent className="pt-0 pb-3">
          <Separator className="mb-3" />
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {[
              { label: "Team Game", result: fixtureData.teamGameResult },
              { label: "Doubles", result: fixtureData.doublesGameResult },
              { label: "Singles", result: fixtureData.singlesGameResult },
            ].map(({ label, result }) => (
              <div key={label}>
                <p className="text-muted-foreground mb-0.5">{label}</p>
                <p className="font-medium">{result}</p>
              </div>
            ))}
          </div>
        </CardContent>
      )}

    </Card>
  );
}

export default function EnhancedFixtureCard(props: EnhancedFixtureCardProps) {
  const { activeTeamId } = useTeam();

  // Season filter + tab live in the URL so they survive opening a fixture
  // (browser Back / the fixture breadcrumb return to the same filtered view).
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const seasonFilter = searchParams.get("season");
  const tab = searchParams.get("tab") ?? "matches";
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const setSeasonFilter = (value: string | null) => setParam("season", value);
  const listQuery = searchParams.toString();
  const detailHrefFor = (id: number) => `/fixtures/${id}${listQuery ? `?${listQuery}` : ""}`;

  const availabilityByFixture = React.useMemo(() => {
    const map = new Map<number, FixtureAvailabilityDetail>();
    for (const a of props.availabilitySummary) {
      map.set(a.fixtureId, a);
    }
    return map;
  }, [props.availabilitySummary]);

  const seasonEndDateMap = React.useMemo(() => {
    const map = new Map<string, Date | null>();
    for (const kpi of props.kpis) {
      map.set(kpi.season, kpi.seasonEndDate);
    }
    return map;
  }, [props.kpis]);

  const bySeasonEndDateDesc = (a: string, b: string) => {
    const da = seasonEndDateMap.get(a);
    const db = seasonEndDateMap.get(b);
    if (da && db) return db.getTime() - da.getTime();
    if (da) return -1;
    if (db) return 1;
    return b.localeCompare(a);
  };

  const sortedSeasons = React.useMemo(
    () => [...props.kpis].sort((a, b) => bySeasonEndDateDesc(a.season, b.season)),
    [props.kpis, seasonEndDateMap]
  );

  const sortedPlayerSummary = React.useMemo(
    () => [...props.playerGameSummary].sort((a, b) => bySeasonEndDateDesc(a.season, b.season)),
    [props.playerGameSummary, seasonEndDateMap]
  );

  return (
    <div className="w-full lg:w-[50%] mx-auto">
      <h1 className="text-3xl font-bold mb-6">Fixtures</h1>
      <div className="flex justify-between items-center gap-2">
        <div>
          <Link href="/fixtures/add-fixture">
            <Button size="sm" className="mb-0" variant="outline">
              Add Match <Plus className="ml-2" size={16} />
            </Button>
          </Link>
        </div>
        <div>
          <Select
            key={seasonFilter ?? "all-seasons"}
            onValueChange={(value) => setSeasonFilter(value === "all-seasons" ? null : value)}
            value={seasonFilter ?? "all-seasons"}
            defaultValue="all-seasons"
          >
            <SelectTrigger className="w-[180px] mb-2">
              <SelectValue placeholder="Select a season" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Seasons</SelectLabel>
                <SelectItem value="all-seasons">All Seasons</SelectItem>
                {sortedSeasons.map((kpi) => (
                  <SelectItem key={kpi.season} value={kpi.season}>
                    {kpi.season}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setParam("tab", v === "matches" ? null : v)} className="w-full mt-2">
        <TabsList className="w-full">
          <TabsTrigger value="matches" className="flex-1 text-xs">Matches</TabsTrigger>
          <TabsTrigger value="overview" className="flex-1 text-xs">Season</TabsTrigger>
          <TabsTrigger value="stats" className="flex-1 text-xs">Stats</TabsTrigger>
          <TabsTrigger value="availability" className="flex-1 text-xs">Availability</TabsTrigger>
        </TabsList>

        {/* Matches */}
        <TabsContent value="matches">
          {props.data
            .filter((f) => (seasonFilter ? f.season === seasonFilter : true))
            .sort((a, b) => {
              const dateA = a.matchDate ? Date.parse(a.matchDate.split("/").reverse().join("-")) : 0;
              const dateB = b.matchDate ? Date.parse(b.matchDate.split("/").reverse().join("-")) : 0;
              return dateB - dateA;
            })
            .map((fixture) => (
              <div key={fixture.id} className="mb-4 mx-auto">
                {fixtureItem({ fixtureData: fixture, activeTeamId, detailHref: detailHrefFor(fixture.id), key: fixture.id })}
              </div>
            ))}
        </TabsContent>

        {/* Season Overview */}
        <TabsContent value="overview">
          {sortedSeasons
            .filter((f) => (seasonFilter ? f.season === seasonFilter : true))
            .map((fixtureKpi) => (
              <div key={fixtureKpi.season} className="mb-4 mx-auto flex-col gap-2">
                {seasonKpiItem({ fixtureKpi, key: fixtureKpi.season })}
              </div>
            ))}
        </TabsContent>

        {/* Player Stats */}
        <TabsContent value="stats">
          {sortedPlayerSummary
            .filter((f) => (seasonFilter ? f.season === seasonFilter : true))
            .map((playerSummary) => (
              <div key={playerSummary.season} className="mb-4 mx-auto flex-col gap-2">
                {seasonPlayerListItem({ data: playerSummary, key: playerSummary.season })}
              </div>
            ))}
        </TabsContent>

        {/* Availability */}
        <TabsContent value="availability">
          <div className="space-y-3 mt-2">
            {props.linkedPlayerId && (
              <div className="flex justify-end">
                <Link href={`/player/${props.linkedPlayerId}/availability`}>
                  <Button variant="outline" size="sm" className="h-7 text-xs">Your availability</Button>
                </Link>
              </div>
            )}
            {props.data
              .filter((f) => (seasonFilter ? f.season === seasonFilter : true))
              .sort((a, b) => {
                const dateA = a.matchDate ? Date.parse(a.matchDate.split("/").reverse().join("-")) : 0;
                const dateB = b.matchDate ? Date.parse(b.matchDate.split("/").reverse().join("-")) : 0;
                return dateB - dateA;
              })
              .map((fixture) => {
                const avail = availabilityByFixture.get(fixture.id);
                const hasResponses = avail && (avail.going.length + avail.notGoing.length + avail.pending.length) > 0;
                return (
                  <Card key={fixture.id}>
                    <CardContent className="py-3 px-3">
                      <div className="flex flex-col gap-2">
                        <Link href={detailHrefFor(fixture.id)} className="block">
                          <p className="text-sm font-medium leading-tight">
                            {fixture.homeTeam}
                            <span className="text-muted-foreground font-normal"> vs </span>
                            {fixture.awayTeam}
                          </p>
                          <p className="text-xs text-muted-foreground">{fixture.matchDate} · {fixture.matchLocation}</p>
                        </Link>
                        <div>
                          {hasResponses ? (
                            <Popover>
                              <PopoverTrigger asChild>
                                <button className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted transition-colors text-xs">
                                  <span className="flex items-center gap-1 text-green-600">
                                    <CheckCircle2 className="h-3.5 w-3.5" />{avail!.going.length}
                                  </span>
                                  <span className="flex items-center gap-1 text-destructive">
                                    <XCircle className="h-3.5 w-3.5" />{avail!.notGoing.length}
                                  </span>
                                  <span className="flex items-center gap-1 text-amber-500">
                                    <Clock className="h-3.5 w-3.5" />{avail!.pending.length}
                                  </span>
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="w-52 p-3 space-y-3" align="end">
                                <div>
                                  <p className="flex items-center gap-1.5 text-xs font-semibold text-green-600 mb-1.5">
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Going ({avail!.going.length})
                                  </p>
                                  {avail!.going.length > 0
                                    ? avail!.going.map((p) => <p key={p.id} className="text-xs text-muted-foreground pl-5">{p.name}</p>)
                                    : <p className="text-xs text-muted-foreground pl-5">None yet</p>}
                                </div>
                                <Separator />
                                <div>
                                  <p className="flex items-center gap-1.5 text-xs font-semibold text-destructive mb-1.5">
                                    <XCircle className="h-3.5 w-3.5" /> Not going ({avail!.notGoing.length})
                                  </p>
                                  {avail!.notGoing.length > 0
                                    ? avail!.notGoing.map((p) => <p key={p.id} className="text-xs text-muted-foreground pl-5">{p.name}</p>)
                                    : <p className="text-xs text-muted-foreground pl-5">None</p>}
                                </div>
                                <Separator />
                                <div>
                                  <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-500 mb-1.5">
                                    <Clock className="h-3.5 w-3.5" /> Pending ({avail!.pending.length})
                                  </p>
                                  {avail!.pending.length > 0
                                    ? avail!.pending.map((p) => <p key={p.id} className="text-xs text-muted-foreground pl-5">{p.name}</p>)
                                    : <p className="text-xs text-muted-foreground pl-5">None</p>}
                                </div>
                              </PopoverContent>
                            </Popover>
                          ) : (
                            <span className="text-xs text-muted-foreground px-2">No responses</span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
