import { notFound } from "next/navigation";
import { TournamentView } from "@/components/tournaments/tournament-view";
import { getTournament } from "@/server/actions/get-tournaments";
import { isTeamAdmin } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function TournamentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  if (!Number.isInteger(tournamentId) || tournamentId <= 0) notFound();

  // Throws for tournaments outside the user's active team — treat as not found.
  const data = await getTournament(tournamentId).catch(() => null);
  if (!data) notFound();
  const isAdmin = await isTeamAdmin();
  const { tournament: t, divisions, divisionTeams, pool } = data;

  return (
    <div className="mx-auto mt-24 w-full px-2 pb-12 lg:w-[94%]">
      <TournamentView
        tournament={{
          id: t.id,
          name: t.name,
          eventDate: t.eventDate?.toISOString() ?? null,
          location: t.location,
          divisionId: t.divisionId,
          divisionName: t.division?.name ?? null,
          legsPerMatch: t.legsPerMatch,
          finalLegs: t.finalLegs,
          status: t.status,
        }}
        entrants={t.entrants
          .sort((a, b) => a.id - b.id)
          .map((e) => ({ id: e.id, name: e.name, playerId: e.playerId, teamId: e.teamId, teamName: e.team?.name ?? null }))}
        matches={t.matches.map((m) => ({
          id: m.id,
          round: m.round,
          position: m.position,
          entrant1Id: m.entrant1Id,
          entrant2Id: m.entrant2Id,
          legs1: m.legs1,
          legs2: m.legs2,
          winnerId: m.winnerId,
          isBye: m.isBye,
        }))}
        pool={pool}
        teams={divisionTeams}
        divisions={divisions}
        isAdmin={isAdmin}
      />
    </div>
  );
}
