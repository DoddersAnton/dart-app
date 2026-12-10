import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin, Plus, Trophy, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TournamentForm } from "@/components/tournaments/tournament-form";
import { StatusBadge } from "@/components/tournaments/tournament-view";
import { getDivisionOptions, getTournaments } from "@/server/actions/get-tournaments";
import { isTeamAdmin } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function TournamentsPage() {
  const [tournaments, divisions, isAdmin] = await Promise.all([getTournaments(), getDivisionOptions(), isTeamAdmin()]);

  return (
    <div className="mx-auto mt-24 w-full space-y-6 px-2 pb-12 lg:w-[80%]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tournaments</h1>
          <p className="text-muted-foreground">Knockout events: draw, bracket and live scores.</p>
        </div>
        {isAdmin && (
          <TournamentForm
            divisions={divisions}
            trigger={
              <Button className="bg-emerald-600 text-white hover:bg-emerald-600/90">
                <Plus className="h-4 w-4" /> New tournament
              </Button>
            }
          />
        )}
      </div>

      {tournaments.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-12 text-center">
          <Trophy className="h-10 w-10 text-muted-foreground" />
          <p className="font-semibold">No tournaments yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {isAdmin
              ? "Create one, add players and let the app arrange the draw."
              : "Your captain or secretary can set one up."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tournaments.map((t) => (
            <li key={t.id}>
              <Link
                href={`/fixtures/tournaments/${t.id}`}
                className="group flex h-full flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-emerald-500/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold leading-tight">{t.name}</p>
                  <StatusBadge status={t.status} />
                </div>
                <div className="space-y-1 text-sm text-muted-foreground">
                  {t.eventDate && (
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4" />
                      {new Date(t.eventDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  )}
                  {t.location && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" /> {t.location}
                    </p>
                  )}
                  <p className="flex items-center gap-1.5">
                    <Users className="h-4 w-4" /> {t.entrantCount} player{t.entrantCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="mt-auto flex items-center justify-between border-t pt-3 text-sm">
                  {t.champion ? (
                    <span className="flex items-center gap-1.5 font-medium">
                      <Trophy className="h-4 w-4 text-amber-500" /> {t.champion}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{t.status === "setup" ? "Draw not made" : "Under way"}</span>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
