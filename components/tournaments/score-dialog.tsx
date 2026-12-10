"use client";

import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { recordTournamentResult } from "@/server/actions/record-tournament-result";
import { legsToWin, roundName, scoreOptions } from "@/lib/tournament";
import { cn } from "@/lib/utils";
import type { BracketMatch, Entrant } from "./types";

// One-tap score entry: every valid best-of-N scoreline as a button, grouped by winner.
export function ScoreDialog({
  match,
  entrants,
  bestOf,
  totalRounds,
  onClose,
}: {
  match: BracketMatch | null;
  entrants: Map<number, Entrant>;
  bestOf: number;
  totalRounds: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const { execute, isPending } = useAction(recordTournamentResult, {
    onSuccess: ({ data }) => {
      if (data?.error) return void toast.error(data.error);
      toast.success(data?.success ?? "Saved");
      onClose();
      router.refresh();
    },
    onError: () => toast.error("Failed to save result"),
  });

  if (!match) return null;
  const e1 = entrants.get(match.entrant1Id ?? -1);
  const e2 = entrants.get(match.entrant2Id ?? -1);
  if (!e1 || !e2) return null;

  const options = scoreOptions(bestOf);
  const p1Wins = options.filter((o) => o.legs1 > o.legs2);
  const p2Wins = options.filter((o) => o.legs2 > o.legs1).reverse();
  const isCurrent = (o: { legs1: number; legs2: number }) => match.legs1 === o.legs1 && match.legs2 === o.legs2;

  const column = (entrant: Entrant, opts: typeof options) => (
    <div className="space-y-2">
      <div className="min-w-0 text-center">
        <p className="truncate font-semibold">{entrant.name}</p>
        <p className="truncate text-xs text-muted-foreground">{entrant.teamName ?? " "}</p>
      </div>
      {opts.map((o) => (
        <Button
          key={`${o.legs1}-${o.legs2}`}
          type="button"
          variant={isCurrent(o) ? "default" : "outline"}
          disabled={isPending}
          onClick={() => execute({ matchId: match.id, legs1: o.legs1, legs2: o.legs2 })}
          className={cn("h-12 w-full font-mono text-lg tabular-nums", isCurrent(o) && "bg-emerald-600 hover:bg-emerald-600/90")}
        >
          {o.legs1} – {o.legs2}
        </Button>
      ))}
      <p className="text-center text-[11px] text-muted-foreground">{entrant.name.split(" ")[0]} wins</p>
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {match.round === totalRounds && <Trophy className="h-4 w-4 text-amber-500" />}
            {roundName(match.round, totalRounds)}
          </DialogTitle>
          <DialogDescription>
            Best of {bestOf} · first to {legsToWin(bestOf)} legs. Tap the final score.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          {column(e1, p1Wins)}
          {column(e2, p2Wins)}
        </div>
        {match.winnerId != null && (
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={() => execute({ matchId: match.id, legs1: null, legs2: null })}
            className="text-muted-foreground"
          >
            Clear result
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
