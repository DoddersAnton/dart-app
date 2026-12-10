"use server";

import { createSafeActionClient } from "next-safe-action";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "..";
import { tournamentMatches, tournaments } from "../schema";
import { recordResultSchema } from "@/types/tournament-schema";
import { bestOfForRound, legsToWin, nextSlot } from "@/lib/tournament";
import { errorMessage, getMatches, loadTournamentForUser, TournamentError } from "../tournaments/access";

const actionClient = createSafeActionClient();

// Records (or clears, with null legs) a match result and moves the winner into
// the next round. Any member of the owning team can score. A result can be
// changed only while the match it fed into hasn't been played.
export const recordTournamentResult = actionClient
  .schema(recordResultSchema)
  .action(async ({ parsedInput: { matchId, legs1, legs2 } }) => {
    try {
      const match = await db.query.tournamentMatches.findFirst({ where: eq(tournamentMatches.id, matchId) });
      if (!match) throw new TournamentError("Match not found");
      const t = await loadTournamentForUser(match.tournamentId);
      if (match.isBye) throw new TournamentError("Byes don't need a score");
      if (match.entrant1Id == null || match.entrant2Id == null) {
        throw new TournamentError("Both players must be known before scoring");
      }

      const all = await getMatches(t.id);
      const totalRounds = Math.max(...all.map((m) => m.round));
      const clearing = legs1 == null && legs2 == null;

      let winnerId: number | null = null;
      if (!clearing) {
        if (legs1 == null || legs2 == null) throw new TournamentError("Enter legs for both players");
        const need = legsToWin(bestOfForRound(t, match.round, totalRounds));
        const valid = (legs1 === need && legs2 < need) || (legs2 === need && legs1 < need);
        if (!valid) throw new TournamentError(`First to ${need} legs wins this match`);
        winnerId = legs1 > legs2 ? match.entrant1Id : match.entrant2Id;
      }

      const next = nextSlot(match.round, match.position, totalRounds);
      const nextMatch = next ? all.find((m) => m.round === next.round && m.position === next.position) : undefined;
      if (nextMatch && nextMatch.winnerId != null && winnerId !== match.winnerId) {
        throw new TournamentError("The next-round match has a result — clear that first");
      }

      await db
        .update(tournamentMatches)
        .set({ legs1, legs2, winnerId, updatedAt: new Date() })
        .where(eq(tournamentMatches.id, matchId));

      if (next && nextMatch) {
        await db
          .update(tournamentMatches)
          .set({ [next.slot === 1 ? "entrant1Id" : "entrant2Id"]: winnerId, updatedAt: new Date() })
          .where(and(eq(tournamentMatches.id, nextMatch.id), eq(tournamentMatches.tournamentId, t.id)));
      }

      const isFinal = match.round === totalRounds;
      const status = isFinal && winnerId != null ? "complete" : "in_progress";
      if (status !== t.status) {
        await db.update(tournaments).set({ status, updatedAt: new Date() }).where(eq(tournaments.id, t.id));
      }

      revalidatePath(`/fixtures/tournaments/${t.id}`);
      if (status !== t.status) revalidatePath("/fixtures/tournaments");
      return { success: clearing ? "Result cleared" : isFinal ? "We have a champion!" : "Result saved" };
    } catch (error) {
      return { error: errorMessage(error, "Failed to save result") };
    }
  });
