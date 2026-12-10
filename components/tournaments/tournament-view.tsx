"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { CalendarDays, ChevronRight, MapPin, Settings2, Shuffle, Trash2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { arrangeTournament, swapTournamentSlots } from "@/server/actions/arrange-tournament";
import { deleteTournament } from "@/server/actions/delete-tournament";
import type { PoolPlayer, TeamOption } from "@/server/actions/get-tournaments";
import { bestOfForRound, bracketSize, isPlayable, roundName } from "@/lib/tournament";
import { BracketMirror } from "./bracket-mirror";
import { EntrantManager } from "./entrant-manager";
import { MatchCard } from "./match-card";
import { RoundsView, type SlotRef } from "./rounds-view";
import { ScoreDialog } from "./score-dialog";
import { TournamentForm } from "./tournament-form";
import type { BracketMatch, Entrant, TournamentInfo } from "./types";

export function TournamentView({
  tournament,
  entrants,
  matches: serverMatches,
  pool,
  teams,
  divisions,
  isAdmin,
}: {
  tournament: TournamentInfo;
  entrants: Entrant[];
  matches: BracketMatch[];
  pool: PoolPlayer[];
  teams: TeamOption[];
  divisions: TeamOption[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  // Local copy so drag-and-drop swaps show instantly; resyncs on refresh.
  const [matches, setMatches] = useState(serverMatches);
  useEffect(() => setMatches(serverMatches), [serverMatches]);

  const [scoring, setScoring] = useState<BracketMatch | null>(null);
  const drawn = matches.length > 0;
  const [tab, setTab] = useState(drawn ? "bracket" : "players");

  const entrantMap = useMemo(() => new Map(entrants.map((e) => [e.id, e])), [entrants]);
  const totalRounds = drawn ? Math.max(...matches.map((m) => m.round)) : 0;
  const realMatches = matches.filter((m) => !m.isBye);
  const played = realMatches.filter((m) => m.winnerId != null).length;
  const locked = played > 0;
  const upNext = matches.filter(isPlayable).sort((a, b) => a.round - b.round || a.position - b.position);
  const final = matches.find((m) => m.round === totalRounds);
  const champion = final?.winnerId != null ? entrantMap.get(final.winnerId) : undefined;
  const runnerUp =
    final?.winnerId != null
      ? entrantMap.get((final.winnerId === final.entrant1Id ? final.entrant2Id : final.entrant1Id) ?? -1)
      : undefined;

  const done = (data?: { success?: string; error?: string }) => {
    if (data?.error) {
      toast.error(data.error);
      setMatches(serverMatches);
      return;
    }
    toast.success(data?.success ?? "Saved");
    router.refresh();
  };
  const arrange = useAction(arrangeTournament, {
    onSuccess: ({ data }) => {
      done(data);
      if (!data?.error) setTab("bracket");
    },
    onError: () => toast.error("Failed to arrange the draw"),
  });
  const swap = useAction(swapTournamentSlots, {
    onSuccess: ({ data }) => done(data),
    onError: () => {
      toast.error("Failed to move player");
      setMatches(serverMatches);
    },
  });
  const remove = useAction(deleteTournament, {
    onSuccess: ({ data }) => {
      if (data?.error) return void toast.error(data.error);
      toast.success("Tournament deleted");
      router.push("/fixtures/tournaments");
    },
  });

  const onSwap = (from: SlotRef, to: SlotRef) => {
    // Optimistic: swap round-1 slots locally, the server rebuilds byes.
    setMatches((ms) => {
      const next = ms.map((m) => ({ ...m }));
      const a = next.find((m) => m.id === from.matchId)!;
      const b = next.find((m) => m.id === to.matchId)!;
      const ka = from.slot === 1 ? "entrant1Id" : "entrant2Id";
      const kb = to.slot === 1 ? "entrant1Id" : "entrant2Id";
      [a[ka], b[kb]] = [b[kb], a[ka]];
      return next;
    });
    swap.execute({ tournamentId: tournament.id, from, to });
  };

  const size = bracketSize(Math.max(entrants.length, 2));
  const byes = entrants.length >= 2 ? size - entrants.length : 0;
  const bestOf = scoring ? bestOfForRound(tournament, scoring.round, totalRounds) : tournament.legsPerMatch;

  const confirmRedraw = () => {
    if (drawn && !window.confirm("Re-draw? The current pairings will be replaced.")) return;
    arrange.execute({ tournamentId: tournament.id });
  };

  return (
    <div className="space-y-6">
      <div>
        <nav aria-label="Breadcrumb" className="mb-3 flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
          <Link href="/fixtures" className="hover:text-foreground">Matches</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link href="/fixtures/tournaments" className="hover:text-foreground">Tournaments</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{tournament.name}</span>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold sm:text-3xl">{tournament.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {tournament.eventDate && (
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  {new Date(tournament.eventDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                </span>
              )}
              {tournament.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {tournament.location}
                </span>
              )}
              {tournament.divisionName && <span>{tournament.divisionName}</span>}
              <span>
                Best of {tournament.legsPerMatch}
                {tournament.finalLegs && tournament.finalLegs !== tournament.legsPerMatch ? ` · Final best of ${tournament.finalLegs}` : ""}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={tournament.status} />
            {isAdmin && (
              <>
                <TournamentForm
                  divisions={divisions}
                  tournament={tournament}
                  trigger={
                    <Button variant="outline" size="icon" aria-label="Tournament settings">
                      <Settings2 className="h-4 w-4" />
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Delete tournament"
                  disabled={remove.isPending}
                  onClick={() => window.confirm(`Delete ${tournament.name}? This can't be undone.`) && remove.execute({ tournamentId: tournament.id })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {champion && (
        <div className="flex items-center gap-4 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-5">
          <Trophy className="h-10 w-10 shrink-0 text-amber-500" />
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-amber-600 dark:text-amber-400">Champion</p>
            <p className="truncate text-2xl font-black">{champion.name}</p>
            {runnerUp && (
              <p className="text-sm text-muted-foreground">
                Beat {runnerUp.name} {Math.max(final!.legs1 ?? 0, final!.legs2 ?? 0)}–{Math.min(final!.legs1 ?? 0, final!.legs2 ?? 0)} in the final
              </p>
            )}
          </div>
        </div>
      )}

      {drawn && !champion && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${realMatches.length ? (played / realMatches.length) * 100 : 0}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {played}/{realMatches.length} matches
            </span>
          </div>
          {upNext.length > 0 && (
            <div>
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-emerald-600 dark:text-emerald-400">
                ● Ready to play — tap to score
              </p>
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                {upNext.map((m) => (
                  <div key={m.id} className="w-56 shrink-0">
                    <p className="mb-1 text-[11px] text-muted-foreground">{roundName(m.round, totalRounds)}</p>
                    <MatchCard match={m} entrants={entrantMap} onScore={setScoring} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="players">Players ({entrants.length})</TabsTrigger>
            <TabsTrigger value="bracket" disabled={!drawn}>Bracket</TabsTrigger>
            <TabsTrigger value="rounds" disabled={!drawn}>Rounds</TabsTrigger>
          </TabsList>
          {isAdmin && !locked && (
            <Button onClick={confirmRedraw} disabled={entrants.length < 2 || arrange.isPending} className="bg-emerald-600 text-white hover:bg-emerald-600/90">
              <Shuffle className="h-4 w-4" />
              {drawn ? "Re-draw" : "Arrange draw"}
            </Button>
          )}
        </div>

        <TabsContent value="players" className="mt-4 space-y-4">
          {entrants.length >= 2 && (
            <p className="text-sm text-muted-foreground">
              {entrants.length} players → {Math.log2(size)} round{size > 2 ? "s" : ""}
              {byes > 0 ? `, ${byes} bye${byes === 1 ? "" : "s"} in round 1` : ""}.
              {drawn && !locked && " Changing players clears the draw."}
              {locked && " Results are in, so the player list is locked."}
            </p>
          )}
          <EntrantManager
            tournamentId={tournament.id}
            entrants={entrants}
            pool={pool}
            teams={teams}
            editable={isAdmin && !locked}
          />
        </TabsContent>

        <TabsContent value="bracket" className="mt-4">
          {drawn && <BracketMirror matches={matches} entrants={entrantMap} totalRounds={totalRounds} onScore={setScoring} />}
        </TabsContent>

        <TabsContent value="rounds" className="mt-4">
          {drawn && (
            <RoundsView
              matches={matches}
              entrants={entrantMap}
              totalRounds={totalRounds}
              onScore={setScoring}
              legs={tournament}
              editable={isAdmin && !locked}
              onSwap={onSwap}
            />
          )}
        </TabsContent>
      </Tabs>

      <ScoreDialog
        key={scoring?.id ?? "none"}
        match={scoring}
        entrants={entrantMap}
        bestOf={bestOf}
        totalRounds={totalRounds}
        onClose={() => setScoring(null)}
      />
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "complete") return <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400">Complete</Badge>;
  if (status === "in_progress") return <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">In progress</Badge>;
  return <Badge variant="secondary">Setup</Badge>;
}
