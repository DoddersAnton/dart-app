"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { GripVertical, Move } from "lucide-react";
import { cn } from "@/lib/utils";
import { bestOfForRound, roundName } from "@/lib/tournament";
import { MatchCard } from "./match-card";
import type { BracketMatch, BracketViewProps, Entrant } from "./types";

export type SlotRef = { matchId: number; slot: 1 | 2 };
const slotId = (s: SlotRef) => `${s.matchId}:${s.slot}`;
const parseSlot = (id: string): SlotRef => {
  const [m, s] = id.split(":");
  return { matchId: Number(m), slot: Number(s) as 1 | 2 };
};

function Chip({ entrant, dragging }: { entrant: Entrant | undefined; dragging?: boolean }) {
  return (
    <div
      className={cn(
        "flex h-10 items-center gap-2 rounded-md border bg-card px-2 text-sm",
        !entrant && "border-dashed text-muted-foreground",
        dragging && "shadow-lg ring-2 ring-emerald-500",
      )}
    >
      {entrant ? <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" /> : <span className="w-4" />}
      <div className="min-w-0 flex-1 leading-tight">
        <p className={cn("truncate", !entrant && "text-xs italic")}>{entrant?.name ?? "BYE"}</p>
        {entrant?.teamName && <p className="truncate text-[10px] text-muted-foreground">{entrant.teamName}</p>}
      </div>
    </div>
  );
}

/** A round-1 slot: droppable always, draggable when it holds a player. */
function Slot({ slot, entrant }: { slot: SlotRef; entrant: Entrant | undefined }) {
  const id = slotId(slot);
  const drag = useDraggable({ id, disabled: !entrant });
  const drop = useDroppable({ id });
  return (
    <div
      ref={(node) => {
        drag.setNodeRef(node);
        drop.setNodeRef(node);
      }}
      {...drag.listeners}
      {...drag.attributes}
      aria-label={entrant ? `Move ${entrant.name}` : "Empty bye slot"}
      className={cn(
        "touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50",
        entrant && "cursor-grab active:cursor-grabbing",
        drag.isDragging && "opacity-30",
        drop.isOver && !drag.isDragging && "ring-2 ring-emerald-500",
      )}
    >
      <Chip entrant={entrant} />
    </div>
  );
}

function EditableRoundOne({
  matches,
  entrants,
  onSwap,
}: {
  matches: BracketMatch[];
  entrants: Map<number, Entrant>;
  onSwap: (from: SlotRef, to: SlotRef) => void;
}) {
  const [active, setActive] = useState<SlotRef | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const entrantAt = (s: SlotRef) => {
    const m = matches.find((x) => x.id === s.matchId);
    const id = s.slot === 1 ? m?.entrant1Id : m?.entrant2Id;
    return id != null ? entrants.get(id) : undefined;
  };

  const onDragStart = (e: DragStartEvent) => setActive(parseSlot(String(e.active.id)));
  const onDragEnd = (e: DragEndEvent) => {
    setActive(null);
    if (!e.over || e.over.id === e.active.id) return;
    onSwap(parseSlot(String(e.active.id)), parseSlot(String(e.over.id)));
  };

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {matches.map((m, i) => (
          <div key={m.id} className="rounded-lg border bg-muted/30 p-2">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Match {i + 1}</p>
            <div className="space-y-1.5">
              <Slot slot={{ matchId: m.id, slot: 1 }} entrant={entrantAt({ matchId: m.id, slot: 1 })} />
              <Slot slot={{ matchId: m.id, slot: 2 }} entrant={entrantAt({ matchId: m.id, slot: 2 })} />
            </div>
          </div>
        ))}
      </div>
      <DragOverlay>{active ? <Chip entrant={entrantAt(active)} dragging /> : null}</DragOverlay>
    </DndContext>
  );
}

/** Rounds stacked top to bottom — the phone-friendly view, and where the draw is adjusted. */
export function RoundsView({
  matches,
  entrants,
  totalRounds,
  onScore,
  legs,
  editable,
  onSwap,
}: BracketViewProps & {
  legs: { legsPerMatch: number; finalLegs: number | null };
  editable: boolean;
  onSwap: (from: SlotRef, to: SlotRef) => void;
}) {
  return (
    <div className="space-y-8">
      {Array.from({ length: totalRounds }, (_, i) => i + 1).map((r) => {
        const ms = matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position);
        const played = ms.filter((m) => !m.isBye && m.winnerId != null).length;
        const real = ms.filter((m) => !m.isBye).length;
        return (
          <section key={r}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold">{roundName(r, totalRounds)}</h3>
              <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
                Best of {bestOfForRound(legs, r, totalRounds)} · {played}/{real} played
              </p>
            </div>
            {r === 1 && editable ? (
              <>
                <p className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Move className="h-3.5 w-3.5" /> Drag players to swap places. The draw locks when the first score is entered.
                </p>
                <EditableRoundOne matches={ms} entrants={entrants} onSwap={onSwap} />
              </>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {ms.map((m) => (
                  <MatchCard key={m.id} match={m} entrants={entrants} onScore={onScore} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
