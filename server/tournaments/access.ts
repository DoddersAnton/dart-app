import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "..";
import { tournamentMatches, tournaments } from "../schema";
import { getActiveTeamId, isLeagueAdmin, requireTeamAdmin } from "@/lib/permissions";
import { buildBracket } from "@/lib/tournament";

/**
 * Loads a tournament the current user may act on: it must belong to their
 * active team (or they're a league admin). With `admin`, also requires a team
 * admin role (captain / secretary). Throws with a user-facing message.
 */
export async function loadTournamentForUser(tournamentId: number, { admin = false } = {}) {
  const t = await db.query.tournaments.findFirst({ where: eq(tournaments.id, tournamentId) });
  if (!t) throw new TournamentError("Tournament not found");
  if (!(await isLeagueAdmin())) {
    const activeTeamId = await getActiveTeamId();
    if (t.teamId !== activeTeamId) throw new TournamentError("This tournament belongs to another team");
  }
  if (admin) await requireTeamAdmin();
  return t;
}

export async function getMatches(tournamentId: number) {
  return db.query.tournamentMatches.findMany({
    where: eq(tournamentMatches.tournamentId, tournamentId),
    orderBy: [asc(tournamentMatches.round), asc(tournamentMatches.position)],
  });
}

/** True once any real (non-bye) match has a result — the draw is then locked. */
export function hasResults(matches: { isBye: boolean; winnerId: number | null }[]) {
  return matches.some((m) => !m.isBye && m.winnerId != null);
}

/** Replaces the whole bracket with one built from these round-1 pairings. */
export async function persistBracket(tournamentId: number, pairs: [number | null, number | null][]) {
  const rows = buildBracket(pairs).map((r) => ({ ...r, tournamentId, updatedAt: new Date() }));
  // neon-http has no transactions: delete then insert. A failed insert leaves no
  // bracket, which the organiser can recover from by arranging again.
  await db.delete(tournamentMatches).where(eq(tournamentMatches.tournamentId, tournamentId));
  await db.insert(tournamentMatches).values(rows);
  await db
    .update(tournaments)
    .set({ status: "in_progress", updatedAt: new Date() })
    .where(eq(tournaments.id, tournamentId));
}

/** Throws away the draw (e.g. after the entrant list changes). */
export async function clearBracket(tournamentId: number) {
  await db.delete(tournamentMatches).where(eq(tournamentMatches.tournamentId, tournamentId));
  await db.update(tournaments).set({ status: "setup", updatedAt: new Date() }).where(eq(tournaments.id, tournamentId));
}

/** An error whose message is safe to show the user. */
export class TournamentError extends Error {}

/** User-facing message: our own / permission errors pass through, anything else (DB etc.) is logged and generic. */
export function errorMessage(error: unknown, fallback: string) {
  if (error instanceof TournamentError) return error.message;
  if (error instanceof Error && error.message.startsWith("Permission denied")) return error.message;
  console.error(fallback, error);
  return fallback;
}
