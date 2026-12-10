"use server";

import { createSafeActionClient } from "next-safe-action";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "..";
import { tournaments } from "../schema";
import { tournamentIdSchema } from "@/types/tournament-schema";
import { errorMessage, loadTournamentForUser } from "../tournaments/access";

const actionClient = createSafeActionClient();

export const deleteTournament = actionClient
  .schema(tournamentIdSchema)
  .action(async ({ parsedInput: { tournamentId } }) => {
    try {
      await loadTournamentForUser(tournamentId, { admin: true });
      // Entrants and matches cascade.
      await db.delete(tournaments).where(eq(tournaments.id, tournamentId));
      revalidatePath("/fixtures/tournaments");
      return { success: "Tournament deleted" };
    } catch (error) {
      return { error: errorMessage(error, "Failed to delete tournament") };
    }
  });
