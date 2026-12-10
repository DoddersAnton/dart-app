"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveTournament } from "@/server/actions/save-tournament";
import { LEG_OPTIONS } from "@/lib/tournament";
import type { TeamOption } from "@/server/actions/get-tournaments";
import type { TournamentInfo } from "./types";

const NONE = "none";
const SAME = "same";

const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

/** Create / edit dialog: name, date, venue, division and legs settings. */
export function TournamentForm({
  divisions,
  tournament,
  trigger,
}: {
  divisions: TeamOption[];
  tournament?: TournamentInfo;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(tournament?.name ?? "");
  const [eventDate, setEventDate] = useState(toDateInput(tournament?.eventDate ?? null));
  const [location, setLocation] = useState(tournament?.location ?? "");
  const [divisionId, setDivisionId] = useState(tournament?.divisionId ? String(tournament.divisionId) : NONE);
  const [legs, setLegs] = useState(String(tournament?.legsPerMatch ?? 3));
  const [finalLegs, setFinalLegs] = useState(tournament?.finalLegs ? String(tournament.finalLegs) : SAME);

  const { execute, isPending } = useAction(saveTournament, {
    onSuccess: ({ data }) => {
      if (data?.error) return void toast.error(data.error);
      toast.success(data?.success ?? "Saved");
      setOpen(false);
      if (!tournament && data?.id) router.push(`/fixtures/tournaments/${data.id}`);
      else router.refresh();
    },
    onError: ({ error }) => toast.error(error.validationErrors ? "Check the form" : "Failed to save tournament"),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    execute({
      id: tournament?.id,
      name,
      eventDate: eventDate || null,
      location: location || null,
      divisionId: divisionId === NONE ? null : Number(divisionId),
      legsPerMatch: Number(legs),
      finalLegs: finalLegs === SAME ? null : Number(finalLegs),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{tournament ? "Tournament settings" : "New tournament"}</DialogTitle>
            <DialogDescription>Knockout format. You&apos;ll add players and arrange the draw next.</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="t-name">Name</Label>
            <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Christmas Singles Cup" required minLength={2} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="t-date">Date</Label>
              <Input id="t-date" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-loc">Venue</Label>
              <Input id="t-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="The Red Lion" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Division</Label>
            <Select value={divisionId} onValueChange={setDivisionId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Any team</SelectItem>
                {divisions.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Limits the team list when adding players.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Legs per match</Label>
              <Select value={legs} onValueChange={setLegs}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEG_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      Best of {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Final</Label>
              <Select value={finalLegs} onValueChange={setFinalLegs}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SAME}>Same as other rounds</SelectItem>
                  {LEG_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      Best of {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {tournament && tournament.status !== "setup" && (
            <p className="text-xs text-muted-foreground">Changing legs applies to scores entered from now on.</p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {tournament ? "Save" : "Create tournament"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
