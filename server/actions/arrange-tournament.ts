"use server";

import { createSafeActionClient } from "next-safe-action";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "..";
import { tournamentEntrants } from "../schema";
import { swapSlotsSchema, tournamentIdSchema } from "@/types/tournament-schema";
import { drawRoundOne } from "@/lib/tournament";
import {
  errorMessage,
  getMatches,
  hasResults,
  loadTournamentForUser,
  persistBracket,
  TournamentError,
} from "../tournaments/access";

const actionClient = createSafeActionClient();

// Random draw into a knockout bracket. Bracket size is the next power of two;
// the shortfall becomes round-1 byes, spread through the draw.
export const arrangeTournament = actionClient
  .schema(tournamentIdSchema)
  .action(async ({ parsedInput: { tournamentId } }) => {
    try {
      await loadTournamentForUser(tournamentId, { admin: true });
      if (hasResults(await getMatches(tournamentId))) {
        throw new TournamentError("Results have been entered — the draw is locked");
      }
      const entrants = await db.query.tournamentEntrants.findMany({
        where: eq(tournamentEntrants.tournamentId, tournamentId),
      });
      if (entrants.length < 2) throw new TournamentError("Add at least two players first");

      await persistBracket(tournamentId, drawRoundOne(entrants));
      revalidatePath(`/fixtures/tournaments/${tournamentId}`);
      revalidatePath("/fixtures/tournaments");
      return { success: "Draw arranged" };
    } catch (error) {
      return { error: errorMessage(error, "Failed to arrange the draw") };
    }
  });

// Drag-and-drop adjustment: swaps two round-1 slots (a player with a player, or
// a player into a bye slot), then rebuilds the empty later rounds and byes.
export const swapTournamentSlots = actionClient
  .schema(swapSlotsSchema)
  .action(async ({ parsedInput: { tournamentId, from, to } }) => {
    try {
      await loadTournamentForUser(tournamentId, { admin: true });
      const matches = await getMatches(tournamentId);
      if (hasResults(matches)) throw new TournamentError("Results have been entered — the draw is locked");

      const roundOne = matches.filter((m) => m.round === 1);
      const pairs = roundOne.map((m) => [m.entrant1Id, m.entrant2Id] as [number | null, number | null]);
      const index = (ref: { matchId: number }) => roundOne.findIndex((m) => m.id === ref.matchId);
      const a = index(from);
      const b = index(to);
      if (a < 0 || b < 0) throw new TournamentError("Only first-round slots can be moved");

      const tmp = pairs[a][from.slot - 1];
      pairs[a][from.slot - 1] = pairs[b][to.slot - 1];
      pairs[b][to.slot - 1] = tmp;
      if (pairs.some(([x, y]) => x == null && y == null)) {
        throw new TournamentError("Every match needs at least one player");
      }

      await persistBracket(tournamentId, pairs);
      revalidatePath(`/fixtures/tournaments/${tournamentId}`);
      return { success: "Draw updated" };
    } catch (error) {
      return { error: errorMessage(error, "Failed to move player") };
    }
  });
