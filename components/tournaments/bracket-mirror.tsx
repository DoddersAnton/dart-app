"use client";

import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { roundName } from "@/lib/tournament";
import { MatchCard } from "./match-card";
import type { BracketMatch, BracketViewProps } from "./types";

// Height of one round-1 match slot. Every column shares the same total height
// and divides it evenly, so each match sits centred between the two it's fed by.
const SLOT = 104;

type Side = "left" | "right";

/**
 * A column of matches on one side of the bracket. Matches are drawn in pairs;
 * each pair has a bracket connector on its inner edge joining the two matches
 * and a stub running on to the next round. A pair's children are equal-height,
 * so match centres sit at 25% / 75% — exactly where the connector ends.
 */
function Column({
  matches,
  side,
  props,
}: {
  matches: BracketMatch[];
  side: Side;
  props: BracketViewProps;
}) {
  const inner = side === "left" ? "right" : "left";
  const card = (m: BracketMatch) => (
    <div key={m.id} className="flex flex-1 items-center">
      <MatchCard match={m} entrants={props.entrants} onScore={props.onScore} />
    </div>
  );

  if (matches.length === 1) {
    return (
      <div className="relative flex h-full flex-col">
        {card(matches[0])}
        <span className={cn("absolute top-1/2 w-6 border-t border-muted-foreground/40", inner === "right" ? "-right-6" : "-left-6")} />
      </div>
    );
  }

  const pairs: BracketMatch[][] = [];
  for (let i = 0; i < matches.length; i += 2) pairs.push(matches.slice(i, i + 2));
  return (
    <div className="flex h-full flex-col">
      {pairs.map((pair) => (
        <div key={pair[0].id} className="relative flex flex-1 flex-col">
          {pair.map(card)}
          <span
            className={cn(
              "absolute top-1/4 bottom-1/4 w-3 border-y border-muted-foreground/40",
              inner === "right" ? "-right-3 rounded-r-md border-r" : "-left-3 rounded-l-md border-l",
            )}
          />
          <span className={cn("absolute top-1/2 w-3 border-t border-muted-foreground/40", inner === "right" ? "-right-6" : "-left-6")} />
        </div>
      ))}
    </div>
  );
}

/** Two-sided bracket: the draw's halves converge on the final in the middle. */
export function BracketMirror(props: BracketViewProps) {
  const { matches, entrants, totalRounds, onScore } = props;
  const inRound = (r: number) => matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position);
  const final = inRound(totalRounds)[0];
  const champion = final?.winnerId != null ? entrants.get(final.winnerId) : undefined;

  const perSideFirstRound = Math.max(1, 2 ** (totalRounds - 2));
  // Floor keeps room above the final for the trophy in small draws.
  const height = Math.max(perSideFirstRound * SLOT, 200);

  const sideRounds = Array.from({ length: totalRounds - 1 }, (_, i) => i + 1);
  const half = (r: number, side: Side) => {
    const ms = inRound(r);
    const mid = ms.length / 2;
    return side === "left" ? ms.slice(0, mid) : ms.slice(mid);
  };

  const heading = (label: string) => (
    <p className="mb-2 truncate text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
  );

  return (
    <div className="overflow-x-auto pb-4">
      <div className="mx-auto flex w-max gap-6">
        {sideRounds.map((r) => (
          <div key={`l${r}`} className="w-40">
            {heading(roundName(r, totalRounds))}
            <div style={{ height }}>
              <Column matches={half(r, "left")} side="left" props={props} />
            </div>
          </div>
        ))}

        <div className="w-48">
          {heading("Final")}
          <div className="flex items-center" style={{ height }}>
            {/* Trophy sits above the card absolutely so the card stays centred on the semis' stubs. */}
            <div className="relative w-full">
              <div
                className={cn(
                  "absolute inset-x-0 bottom-full mb-3 flex flex-col items-center gap-1 text-center transition-opacity",
                  champion ? "opacity-100" : "opacity-40",
                )}
              >
                <Trophy className={cn("h-8 w-8", champion ? "text-amber-500" : "text-muted-foreground")} />
                <p className="max-w-full truncate text-sm font-bold">{champion?.name ?? "Champion"}</p>
              </div>
              {final && (
                <MatchCard match={final} entrants={entrants} onScore={onScore} className="ring-1 ring-amber-500/30" />
              )}
            </div>
          </div>
        </div>

        {[...sideRounds].reverse().map((r) => (
          <div key={`r${r}`} className="w-40">
            {heading(roundName(r, totalRounds))}
            <div style={{ height }}>
              <Column matches={half(r, "right")} side="right" props={props} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
