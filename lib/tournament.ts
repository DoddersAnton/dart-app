// Pure single-elimination bracket helpers, shared by server actions and the UI.

export type BracketMatch = {
  id: number;
  round: number;
  position: number;
  entrant1Id: number | null;
  entrant2Id: number | null;
  legs1: number | null;
  legs2: number | null;
  winnerId: number | null;
  isBye: boolean;
};

export const LEG_OPTIONS = [1, 3, 5, 7, 9, 11] as const;

/** Smallest power of two that fits n entrants (min 2). */
export function bracketSize(n: number): number {
  let size = 2;
  while (size < n) size *= 2;
  return size;
}

export function roundCount(n: number): number {
  return Math.log2(bracketSize(n));
}

/** Legs needed to win a best-of-N match. */
export function legsToWin(bestOf: number): number {
  return Math.floor(bestOf / 2) + 1;
}

export function bestOfForRound(
  t: { legsPerMatch: number; finalLegs: number | null },
  round: number,
  totalRounds: number,
): number {
  return round === totalRounds && t.finalLegs ? t.finalLegs : t.legsPerMatch;
}

export function roundName(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return "Final";
  if (fromEnd === 1) return "Semi-finals";
  if (fromEnd === 2) return "Quarter-finals";
  return `Last ${2 ** (fromEnd + 1)}`;
}

/**
 * Standard bracket seed order for a power-of-two size, e.g. 8 → [1,8,4,5,2,7,3,6].
 * Placing seeds in this order keeps top seeds apart until late rounds and —
 * because empty seeds (n+1..size) become byes — spreads byes evenly and never
 * pairs two byes together.
 */
export function seedOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const next = order.length * 2 + 1;
    order = order.flatMap((s) => [s, next - s]);
  }
  return order;
}

/** Round-1 pairings for entrants in seed order; null = bye. */
export function roundOnePairs(seeded: number[]): [number | null, number | null][] {
  const size = bracketSize(seeded.length);
  const slots = seedOrder(size).map((seed) => seeded[seed - 1] ?? null);
  const pairs: [number | null, number | null][] = [];
  for (let i = 0; i < slots.length; i += 2) pairs.push([slots[i], slots[i + 1]]);
  return pairs;
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Random draw that avoids team-mates meeting in round 1 where possible: tries a
 * number of shuffles and keeps the one with the fewest same-team pairings.
 */
export function drawRoundOne(
  entrants: { id: number; teamId: number | null }[],
): [number | null, number | null][] {
  const teamOf = new Map(entrants.map((e) => [e.id, e.teamId]));
  const clashes = (pairs: [number | null, number | null][]) =>
    pairs.filter(([a, b]) => a != null && b != null && teamOf.get(a) != null && teamOf.get(a) === teamOf.get(b)).length;

  let best = roundOnePairs(shuffle(entrants.map((e) => e.id)));
  let bestClashes = clashes(best);
  for (let i = 0; i < 300 && bestClashes > 0; i++) {
    const candidate = roundOnePairs(shuffle(entrants.map((e) => e.id)));
    const c = clashes(candidate);
    if (c < bestClashes) {
      best = candidate;
      bestClashes = c;
    }
  }
  return best;
}

export type MatchRow = Omit<BracketMatch, "id">;

/**
 * Builds every match row for a bracket from its round-1 pairings: later rounds
 * start empty, and byes are resolved by advancing the lone entrant.
 */
export function buildBracket(pairs: [number | null, number | null][]): MatchRow[] {
  const rounds = Math.log2(pairs.length * 2);
  const rows: MatchRow[] = [];
  for (let r = 1; r <= rounds; r++) {
    const count = 2 ** (rounds - r);
    for (let p = 0; p < count; p++) {
      rows.push({ round: r, position: p, entrant1Id: null, entrant2Id: null, legs1: null, legs2: null, winnerId: null, isBye: false });
    }
  }
  const at = (r: number, p: number) => rows.find((m) => m.round === r && m.position === p)!;

  pairs.forEach(([a, b], p) => {
    const m = at(1, p);
    m.entrant1Id = a;
    m.entrant2Id = b;
    if ((a == null) !== (b == null)) {
      m.isBye = true;
      m.winnerId = a ?? b;
      if (rounds > 1) {
        const next = at(2, Math.floor(p / 2));
        if (p % 2 === 0) next.entrant1Id = m.winnerId;
        else next.entrant2Id = m.winnerId;
      }
    }
  });
  return rows;
}

/** Where a match's winner goes next, or null for the final. */
export function nextSlot(round: number, position: number, totalRounds: number) {
  if (round >= totalRounds) return null;
  return { round: round + 1, position: Math.floor(position / 2), slot: (position % 2 === 0 ? 1 : 2) as 1 | 2 };
}

/** A match that has two entrants and no result yet. */
export function isPlayable(m: BracketMatch): boolean {
  return !m.isBye && m.entrant1Id != null && m.entrant2Id != null && m.winnerId == null;
}

/** Valid scorelines for a best-of-N match, from entrant 1's perspective. */
export function scoreOptions(bestOf: number): { legs1: number; legs2: number }[] {
  const w = legsToWin(bestOf);
  const out: { legs1: number; legs2: number }[] = [];
  for (let l = 0; l < w; l++) out.push({ legs1: w, legs2: l });
  for (let l = w - 1; l >= 0; l--) out.push({ legs1: l, legs2: w });
  return out;
}
