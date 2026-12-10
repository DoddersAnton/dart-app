"use server";

import { createSafeActionClient } from "next-safe-action";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "..";
import { players, playerTeams, tournamentEntrants } from "../schema";
import { addEntrantSchema, addTeamEntrantsSchema, removeEntrantSchema } from "@/types/tournament-schema";
import {
  clearBracket,
  errorMessage,
  getMatches,
  hasResults,
  loadTournamentForUser,
  TournamentError,
} from "../tournaments/access";

const actionClient = createSafeActionClient();

// The entrant list can change until the first result is in. Changing it after
// the draw discards the draw, so the organiser re-arranges.
async function assertEntrantsEditable(tournamentId: number) {
  const matches = await getMatches(tournamentId);
  if (hasResults(matches)) {
    throw new TournamentError("Results have been entered — players can no longer be changed");
  }
  return matches.length > 0;
}

export const addTournamentEntrant = actionClient
  .schema(addEntrantSchema)
  .action(async ({ parsedInput: { tournamentId, playerId, name, teamId } }) => {
    try {
      await loadTournamentForUser(tournamentId, { admin: true });
      const hadDraw = await assertEntrantsEditable(tournamentId);

      let displayName = name?.trim() ?? "";
      if (playerId) {
        const player = await db.query.players.findFirst({ where: eq(players.id, playerId) });
        if (!player) throw new TournamentError("Player not found");
        displayName = player.name;
        const existing = await db.query.tournamentEntrants.findFirst({
          where: and(eq(tournamentEntrants.tournamentId, tournamentId), eq(tournamentEntrants.playerId, playerId)),
        });
        if (existing) throw new TournamentError(`${player.name} is already entered`);
      }

      const [entrant] = await db
        .insert(tournamentEntrants)
        .values({ tournamentId, playerId: playerId ?? null, name: displayName, teamId: teamId ?? null })
        .returning({ id: tournamentEntrants.id });

      if (hadDraw) await clearBracket(tournamentId);
      revalidatePath(`/fixtures/tournaments/${tournamentId}`);
      return { success: `${displayName} added${hadDraw ? " — re-arrange the draw" : ""}`, id: entrant.id };
    } catch (error) {
      return { error: errorMessage(error, "Failed to add player") };
    }
  });

export const removeTournamentEntrant = actionClient
  .schema(removeEntrantSchema)
  .action(async ({ parsedInput: { tournamentId, entrantId } }) => {
    try {
      await loadTournamentForUser(tournamentId, { admin: true });
      const hadDraw = await assertEntrantsEditable(tournamentId);
      // Clear the draw first so no match row still points at the entrant.
      if (hadDraw) await clearBracket(tournamentId);
      await db
        .delete(tournamentEntrants)
        .where(and(eq(tournamentEntrants.id, entrantId), eq(tournamentEntrants.tournamentId, tournamentId)));
      revalidatePath(`/fixtures/tournaments/${tournamentId}`);
      return { success: hadDraw ? "Player removed — re-arrange the draw" : "Player removed" };
    } catch (error) {
      return { error: errorMessage(error, "Failed to remove player") };
    }
  });

// Quick add: every member of a team who isn't already entered.
export const addTournamentTeam = actionClient
  .schema(addTeamEntrantsSchema)
  .action(async ({ parsedInput: { tournamentId, teamId } }) => {
    try {
      await loadTournamentForUser(tournamentId, { admin: true });
      const hadDraw = await assertEntrantsEditable(tournamentId);

      const members = await db
        .select({ playerId: playerTeams.playerId })
        .from(playerTeams)
        .where(eq(playerTeams.teamId, teamId));
      const existing = await db.query.tournamentEntrants.findMany({
        where: eq(tournamentEntrants.tournamentId, tournamentId),
        columns: { playerId: true },
      });
      const entered = new Set(existing.map((e) => e.playerId));
      const ids = members.map((m) => m.playerId).filter((id) => !entered.has(id));
      if (ids.length === 0) return { success: "Everyone from that team is already entered" };

      const rows = await db.select({ id: players.id, name: players.name }).from(players).where(inArray(players.id, ids));
      await db
        .insert(tournamentEntrants)
        .values(rows.map((p) => ({ tournamentId, playerId: p.id, name: p.name, teamId })))
        .onConflictDoNothing();

      if (hadDraw) await clearBracket(tournamentId);
      revalidatePath(`/fixtures/tournaments/${tournamentId}`);
      return { success: `Added ${rows.length} player${rows.length === 1 ? "" : "s"}${hadDraw ? " — re-arrange the draw" : ""}` };
    } catch (error) {
      return { error: errorMessage(error, "Failed to add team") };
    }
  });
