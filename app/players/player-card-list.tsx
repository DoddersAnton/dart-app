"use client";

import { Input } from "@/components/ui/input";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface Player {
  id: number;
  name: string;
  nickname: string | null;
  imgUrl?: string | null;
}

interface PlayerCardListProps {
  players: Player[];
  roleMap?: Record<number, string>;
}

// Non-player team roles get a small badge on the tile.
const ROLE_BADGES: Record<string, { label: string; className: string }> = {
  captain: { label: "Captain", className: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" },
  vice_captain: { label: "Vice Capt.", className: "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400" },
  treasurer: { label: "Treasurer", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" },
  secretary: { label: "Secretary", className: "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-400" },
};

// Stable per-player colour for the initials fallback.
const INITIALS_COLOURS = [
  "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300",
  "bg-lime-100 text-lime-700 dark:bg-lime-950/50 dark:text-lime-300",
  "bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/50 dark:text-fuchsia-300",
];

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function PlayerCardList({ players, roleMap = {} }: PlayerCardListProps) {
  const [search, setSearch] = useState("");
  const [avatarMap, setAvatarMap] = useState<Record<number, string>>({});

  useEffect(() => {
    const avatars = window.localStorage.getItem("players-avatars");
    if (avatars) {
      setAvatarMap(JSON.parse(avatars));
    }
  }, []);

  const filteredPlayers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return players;
    }

    return players.filter(
      (player) =>
        player.name.toLowerCase().includes(term) ||
        (player.nickname ?? "").toLowerCase().includes(term),
    );
  }, [players, search]);

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search players by name or nickname..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {filteredPlayers.length ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {filteredPlayers.map((player) => {
            const avatarSrc = player.imgUrl || avatarMap[player.id];
            const role = ROLE_BADGES[roleMap[player.id] ?? ""];

            return (
              <Link key={player.id} href={`/player/${player.id}`} className="group">
                <div className="flex h-full flex-col items-center gap-1.5 rounded-xl border bg-card px-2 pb-2.5 pt-3 text-center transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/60 group-hover:shadow-md">
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt={`${player.name} avatar`}
                      width={56}
                      height={56}
                      unoptimized
                      className="h-14 w-14 rounded-full object-cover ring-2 ring-border transition-all group-hover:ring-primary"
                    />
                  ) : (
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-full text-sm font-bold ring-2 ring-border transition-all group-hover:ring-primary ${INITIALS_COLOURS[player.id % INITIALS_COLOURS.length]}`}
                    >
                      {getInitials(player.name)}
                    </div>
                  )}
                  <div className="w-full min-w-0">
                    <p className="truncate text-xs font-semibold leading-tight transition-colors group-hover:text-primary sm:text-sm">
                      {player.name}
                    </p>
                    <p className="truncate text-[11px] leading-tight text-muted-foreground">
                      {player.nickname ? `"${player.nickname}"` : "\u00A0"}
                    </p>
                  </div>
                  {role && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${role.className}`}>
                      {role.label}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="py-8 text-center text-muted-foreground text-sm">No players found.</p>
      )}
    </div>
  );
}
