import { z } from "zod";

const bestOf = z.number().int().min(1).max(21).refine((n) => n % 2 === 1, "Legs must be an odd number");

export const tournamentSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, "Give the tournament a name").max(255),
  eventDate: z.string().optional().nullable(),
  location: z.string().trim().max(255).optional().nullable(),
  divisionId: z.number().int().positive().optional().nullable(),
  legsPerMatch: bestOf,
  finalLegs: bestOf.optional().nullable(),
});
export type zTournamentSchema = z.infer<typeof tournamentSchema>;

export const tournamentIdSchema = z.object({ tournamentId: z.number().int().positive() });

export const addEntrantSchema = z
  .object({
    tournamentId: z.number().int().positive(),
    playerId: z.number().int().positive().optional().nullable(),
    name: z.string().trim().max(255).optional(),
    teamId: z.number().int().positive().optional().nullable(),
  })
  .refine((v) => v.playerId != null || (v.name?.length ?? 0) >= 2, {
    message: "Pick a player or type a name",
    path: ["name"],
  });

export const removeEntrantSchema = z.object({
  tournamentId: z.number().int().positive(),
  entrantId: z.number().int().positive(),
});

const slotRef = z.object({ matchId: z.number().int().positive(), slot: z.union([z.literal(1), z.literal(2)]) });
export const swapSlotsSchema = z.object({
  tournamentId: z.number().int().positive(),
  from: slotRef,
  to: slotRef,
});

export const recordResultSchema = z.object({
  matchId: z.number().int().positive(),
  // Both null clears the result.
  legs1: z.number().int().min(0).max(11).nullable(),
  legs2: z.number().int().min(0).max(11).nullable(),
});

export const addTeamEntrantsSchema = z.object({
  tournamentId: z.number().int().positive(),
  teamId: z.number().int().positive(),
});
