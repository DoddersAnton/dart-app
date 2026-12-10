"use server";

import { desc, eq, inArray } from "drizzle-orm";
import { db } from "..";
import { fixtures, leagueTable, players, playerTeams, team, tournaments } from "../schema";
import { getActiveTeamId } from "@/lib/permissions";
import { loadTournamentForUser } from "../tournaments/access";

export type TournamentListItem = {
  id: number;
  name: string;
  eventDate: string | null;
  location: string | null;
  status: string;
  entrantCount: number;
  champion: string | null;
};

export async function getTournaments(): Promise<TournamentListItem[]> {
  const teamId = await getActiveTeamId();
  if (!teamId) return [];
  const rows = await db.query.tournaments.findMany({
    where: eq(tournaments.teamId, teamId),
    with: { entrants: true, matches: true },
    orderBy: [desc(tournaments.eventDate), desc(tournaments.createdAt)],
  });
  return rows.map((t) => {
    const totalRounds = Math.max(0, ...t.matches.map((m) => m.round));
    const final = t.matches.find((m) => m.round === totalRounds);
    return {
      id: t.id,
      name: t.name,
      eventDate: t.eventDate?.toISOString() ?? null,
      location: t.location,
      status: t.status,
      entrantCount: t.entrants.length,
      champion: final?.winnerId ? t.entrants.find((e) => e.id === final.winnerId)?.name ?? null : null,
    };
  });
}

export type TeamOption = { id: number; name: string };
export type PoolPlayer = { id: number; name: string; nickname: string | null; teamIds: number[] };

/**
 * Teams in a division: any team that has played a fixture or appeared in the
 * league table for it. Without a division, every team.
 */
export async function getDivisionTeams(divisionId: number | null): Promise<TeamOption[]> {
  if (!divisionId) {
    return db.select({ id: team.id, name: team.name }).from(team).orderBy(team.name);
  }
  const [fx, lt] = await Promise.all([
    db
      .select({ home: fixtures.homeTeamId, away: fixtures.awayTeamId })
      .from(fixtures)
      .where(eq(fixtures.divisionId, divisionId)),
    db.select({ teamId: leagueTable.teamId }).from(leagueTable).where(eq(leagueTable.divisionId, divisionId)),
  ]);
  const ids = new Set<number>();
  fx.forEach((f) => [f.home, f.away].forEach((id) => id != null && ids.add(id)));
  lt.forEach((r) => ids.add(r.teamId));
  if (ids.size === 0) return db.select({ id: team.id, name: team.name }).from(team).orderBy(team.name);
  return db
    .select({ id: team.id, name: team.name })
    .from(team)
    .where(inArray(team.id, [...ids]))
    .orderBy(team.name);
}

export async function getTournament(id: number) {
  const t = await loadTournamentForUser(id);
  const [full, divisions, divisionTeams, pool] = await Promise.all([
    db.query.tournaments.findFirst({
      where: eq(tournaments.id, id),
      with: { entrants: { with: { team: true } }, matches: true, division: true },
    }),
    db.query.division.findMany({ orderBy: (d, { asc }) => [asc(d.name)] }),
    getDivisionTeams(t.divisionId),
    getPlayerPool(),
  ]);
  if (!full) return null;
  return { tournament: full, divisions: divisions.map((d) => ({ id: d.id, name: d.name })), divisionTeams, pool };
}

/** Every player with the teams they belong to — for the search-and-add box. */
async function getPlayerPool(): Promise<PoolPlayer[]> {
  const [rows, memberships] = await Promise.all([
    db.select({ id: players.id, name: players.name, nickname: players.nickname }).from(players).orderBy(players.name),
    db.select({ playerId: playerTeams.playerId, teamId: playerTeams.teamId }).from(playerTeams),
  ]);
  const teamsByPlayer = new Map<number, number[]>();
  memberships.forEach((m) => teamsByPlayer.set(m.playerId, [...(teamsByPlayer.get(m.playerId) ?? []), m.teamId]));
  return rows.map((p) => ({ ...p, teamIds: teamsByPlayer.get(p.id) ?? [] }));
}

export async function getDivisionOptions(): Promise<TeamOption[]> {
  return db.query.division.findMany({ columns: { id: true, name: true }, orderBy: (d, { asc }) => [asc(d.name)] });
}
