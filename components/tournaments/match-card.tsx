"use client";

import { cn } from "@/lib/utils";
import { isPlayable } from "@/lib/tournament";
import type { BracketMatch, Entrant } from "./types";

function Row({
  entrant,
  legs,
  isWinner,
  isLoser,
  placeholder,
}: {
  entrant: Entrant | undefined;
  legs: number | null;
  isWinner: boolean;
  isLoser: boolean;
  placeholder: string;
}) {
  return (
    <div
      className={cn(
        "flex h-10 items-center gap-2 px-2.5 text-sm",
        isWinner && "bg-emerald-500/10 font-semibold",
        isLoser && "text-muted-foreground",
      )}
    >
      <div className="min-w-0 flex-1 leading-tight">
        {entrant ? (
          <>
            <p className="truncate">{entrant.name}</p>
            {entrant.teamName && <p className="truncate text-[10px] font-normal text-muted-foreground">{entrant.teamName}</p>}
          </>
        ) : (
          <p className="truncate text-xs italic text-muted-foreground">{placeholder}</p>
        )}
      </div>
      {legs != null && (
        <span className={cn("w-5 text-right font-mono tabular-nums", isWinner && "text-emerald-600 dark:text-emerald-400")}>
          {legs}
        </span>
      )}
    </div>
  );
}

/** One bracket match: two entrant rows, legs, winner highlight. Clickable to score. */
export function MatchCard({
  match,
  entrants,
  onScore,
  className,
}: {
  match: BracketMatch;
  entrants: Map<number, Entrant>;
  onScore?: (m: BracketMatch) => void;
  className?: string;
}) {
  const e1 = match.entrant1Id != null ? entrants.get(match.entrant1Id) : undefined;
  const e2 = match.entrant2Id != null ? entrants.get(match.entrant2Id) : undefined;
  const done = match.winnerId != null;
  const ready = isPlayable(match);
  const clickable = !!onScore && !match.isBye && e1 && e2;
  const placeholder = match.round === 1 ? "BYE" : "TBD";

  const body = (
    <>
      <Row entrant={e1} legs={match.isBye ? null : match.legs1} placeholder={placeholder}
        isWinner={done && match.winnerId === match.entrant1Id} isLoser={done && match.winnerId !== match.entrant1Id} />
      <div className="h-px bg-border" />
      <Row entrant={e2} legs={match.isBye ? null : match.legs2} placeholder={placeholder}
        isWinner={done && match.winnerId === match.entrant2Id} isLoser={done && match.winnerId !== match.entrant2Id} />
      {ready && (
        <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5" aria-label="Ready to play">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
      )}
    </>
  );

  const base = cn(
    "relative w-full overflow-hidden rounded-lg border bg-card text-left shadow-xs [&>div:first-child]:rounded-t-lg",
    match.isBye && "opacity-60",
    ready && "border-emerald-500/50",
    className,
  );

  if (!clickable) return <div className={base}>{body}</div>;
  return (
    <button
      type="button"
      onClick={() => onScore!(match)}
      className={cn(base, "overflow-visible transition-colors hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50")}
      aria-label={`${done ? "Edit" : "Enter"} score: ${e1!.name} vs ${e2!.name}`}
    >
      {body}
    </button>
  );
}
