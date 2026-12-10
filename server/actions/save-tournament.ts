"use server";

import { createSafeActionClient } from "next-safe-action";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "..";
import { tournaments } from "../schema";
import { tournamentSchema } from "@/types/tournament-schema";
import { getActiveTeamId, requireTeamAdmin } from "@/lib/permissions";
import { errorMessage, loadTournamentForUser, TournamentError } from "../tournaments/access";

const actionClient = createSafeActionClient();

// Creates a tournament for the active team, or updates its details/legs.
export const saveTournament = actionClient
  .schema(tournamentSchema)
  .action(async ({ parsedInput: { id, name, eventDate, location, divisionId, legsPerMatch, finalLegs } }) => {
    try {
      const values = {
        name,
        eventDate: eventDate ? new Date(eventDate) : null,
        location: location || null,
        divisionId: divisionId ?? null,
        legsPerMatch,
        finalLegs: finalLegs ?? null,
        updatedAt: new Date(),
      };

      if (id) {
        await loadTournamentForUser(id, { admin: true });
        await db.update(tournaments).set(values).where(eq(tournaments.id, id));
        revalidatePath(`/fixtures/tournaments/${id}`);
        revalidatePath("/fixtures/tournaments");
        return { success: "Tournament updated", id };
      }

      await requireTeamAdmin();
      const teamId = await getActiveTeamId();
      if (!teamId) throw new TournamentError("Select a team before creating a tournament");
      const [created] = await db.insert(tournaments).values({ ...values, teamId }).returning({ id: tournaments.id });
      revalidatePath("/fixtures/tournaments");
      return { success: "Tournament created", id: created.id };
    } catch (error) {
      return { error: errorMessage(error, "Failed to save tournament") };
    }
  });
