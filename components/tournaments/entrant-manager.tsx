"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { Plus, Search, UserPlus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  addTournamentEntrant,
  addTournamentTeam,
  removeTournamentEntrant,
} from "@/server/actions/tournament-entrants";
import type { PoolPlayer, TeamOption } from "@/server/actions/get-tournaments";
import type { Entrant } from "./types";

const NO_TEAM = "none";

type Selection = { kind: "player"; player: PoolPlayer } | { kind: "guest"; name: string };

/**
 * Search the player database and add to the tournament, or add a guest by
 * name. Each entrant can be tied to a team in the division.
 */
export function EntrantManager({
  tournamentId,
  entrants,
  pool,
  teams,
  editable,
}: {
  tournamentId: number;
  entrants: Entrant[];
  pool: PoolPlayer[];
  teams: TeamOption[];
  editable: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [teamId, setTeamId] = useState<string>(NO_TEAM);
  const [bulkTeam, setBulkTeam] = useState<string>("");

  const teamName = useMemo(() => new Map(teams.map((t) => [t.id, t.name])), [teams]);
  const enteredIds = useMemo(() => new Set(entrants.map((e) => e.playerId).filter(Boolean)), [entrants]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return pool
      .filter((p) => !enteredIds.has(p.id))
      .filter((p) => p.name.toLowerCase().includes(q) || p.nickname?.toLowerCase().includes(q))
      .slice(0, 8);
  }, [pool, query, enteredIds]);

  const exactMatch = results.some((p) => p.name.toLowerCase() === query.trim().toLowerCase());
  const options: Selection[] = [
    ...results.map((player) => ({ kind: "player" as const, player })),
    ...(query.trim().length >= 2 && !exactMatch ? [{ kind: "guest" as const, name: query.trim() }] : []),
  ];

  const done = (data?: { success?: string; error?: string }) => {
    if (data?.error) return void toast.error(data.error);
    toast.success(data?.success ?? "Saved");
    router.refresh();
  };

  const add = useAction(addTournamentEntrant, {
    onSuccess: ({ data }) => {
      done(data);
      if (!data?.error) {
        setSelection(null);
        setQuery("");
        setTeamId(NO_TEAM);
        inputRef.current?.focus();
      }
    },
    onError: () => toast.error("Failed to add player"),
  });
  const remove = useAction(removeTournamentEntrant, {
    onSuccess: ({ data }) => done(data),
    onError: () => toast.error("Failed to remove player"),
  });
  const addTeam = useAction(addTournamentTeam, {
    onSuccess: ({ data }) => done(data),
    onError: () => toast.error("Failed to add team"),
  });

  const choose = (s: Selection) => {
    setSelection(s);
    setOpen(false);
    if (s.kind === "player") {
      setQuery(s.player.name);
      // Default to the player's team in this division, if they have one.
      const t = s.player.teamIds.find((id) => teamName.has(id));
      setTeamId(t ? String(t) : NO_TEAM);
    }
  };

  const submit = () => {
    const s = selection ?? options[0];
    if (!s) return;
    add.execute({
      tournamentId,
      playerId: s.kind === "player" ? s.player.id : null,
      name: s.kind === "guest" ? s.name : undefined,
      teamId: teamId === NO_TEAM ? null : Number(teamId),
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => Math.min(h + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && options[highlight]) choose(options[highlight]);
      else submit();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="space-y-5">
      {editable && (
        <div className="rounded-xl border bg-card p-4">
          <p className="mb-3 text-sm font-semibold">Add players</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                placeholder="Search players or type a new name…"
                className="pl-9"
                role="combobox"
                aria-expanded={open && options.length > 0}
                aria-controls="entrant-results"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelection(null);
                  setHighlight(0);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 120)}
                onKeyDown={onKeyDown}
              />
              {open && options.length > 0 && (
                <ul
                  id="entrant-results"
                  role="listbox"
                  className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md"
                >
                  {options.map((o, i) => (
                    <li
                      key={o.kind === "player" ? o.player.id : "guest"}
                      role="option"
                      aria-selected={i === highlight}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setHighlight(i)}
                      onClick={() => choose(o)}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
                        i === highlight && "bg-accent",
                      )}
                    >
                      {o.kind === "player" ? (
                        <>
                          <span className="truncate">
                            {o.player.name}
                            {o.player.nickname && <span className="text-muted-foreground"> ({o.player.nickname})</span>}
                          </span>
                          <span className="ml-auto truncate text-xs text-muted-foreground">
                            {o.player.teamIds.map((id) => teamName.get(id)).filter(Boolean).join(", ")}
                          </span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4 text-emerald-600" />
                          <span className="truncate">
                            Add <strong>&ldquo;{o.name}&rdquo;</strong> as a guest
                          </span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Select value={teamId} onValueChange={setTeamId}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Team">
                <SelectValue placeholder="Team" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_TEAM}>No team</SelectItem>
                {teams.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" onClick={submit} disabled={add.isPending || (options.length === 0 && !selection)}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center">
            <p className="text-xs text-muted-foreground sm:mr-auto">Quick add a whole team</p>
            <Select value={bulkTeam} onValueChange={setBulkTeam}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Team to add">
                <SelectValue placeholder="Choose team" />
              </SelectTrigger>
              <SelectContent>
                {teams.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              disabled={!bulkTeam || addTeam.isPending}
              onClick={() => addTeam.execute({ tournamentId, teamId: Number(bulkTeam) })}
            >
              <Users className="h-4 w-4" /> Add team
            </Button>
          </div>
        </div>
      )}

      {entrants.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No players yet. Search above to add them.
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {entrants.map((e, i) => (
            <li key={e.id} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2">
              <span className="w-5 text-right font-mono text-xs text-muted-foreground">{i + 1}</span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-medium">{e.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {e.teamName ?? "No team"}
                  {!e.playerId && " · Guest"}
                </p>
              </div>
              {editable && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground"
                  aria-label={`Remove ${e.name}`}
                  disabled={remove.isPending}
                  onClick={() => remove.execute({ tournamentId, entrantId: e.id })}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
