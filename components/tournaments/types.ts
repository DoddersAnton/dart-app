import type { BracketMatch } from "@/lib/tournament";

export type Entrant = {
  id: number;
  name: string;
  playerId: number | null;
  teamId: number | null;
  teamName: string | null;
};

export type TournamentInfo = {
  id: number;
  name: string;
  eventDate: string | null;
  location: string | null;
  divisionId: number | null;
  divisionName: string | null;
  legsPerMatch: number;
  finalLegs: number | null;
  status: string;
};

export type { BracketMatch };

/** Props every bracket view needs to draw and score matches. */
export type BracketViewProps = {
  matches: BracketMatch[];
  entrants: Map<number, Entrant>;
  totalRounds: number;
  onScore?: (match: BracketMatch) => void;
};
