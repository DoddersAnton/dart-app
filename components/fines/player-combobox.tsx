"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";

type PlayerOption = { id: number; name: string; nickname: string | null };

const labelFor = (p: PlayerOption) => (p.nickname ? `${p.name} (${p.nickname})` : p.name);

// Searchable single-player picker (search matches name or nickname).
export default function PlayerCombobox({
  players,
  value,
  onChange,
  placeholder = "Select a player",
  disabled,
}: {
  players: PlayerOption[];
  value: number | undefined | null;
  onChange: (playerId: number) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = players.find((p) => p.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between font-normal", !selected && "text-muted-foreground")}
        >
          <span className="flex items-center gap-2 truncate">
            <UserIcon className="h-4 w-4 shrink-0 opacity-60" />
            {selected ? labelFor(selected) : placeholder}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search players..." />
          <CommandList>
            <CommandEmpty>No player found.</CommandEmpty>
            <CommandGroup>
              {players.map((p) => (
                <CommandItem
                  key={p.id}
                  // cmdk filters on `value`; include both name and nickname.
                  value={`${p.name} ${p.nickname ?? ""} ${p.id}`}
                  onSelect={() => {
                    onChange(p.id);
                    setOpen(false);
                  }}
                >
                  <Check className={cn("h-4 w-4", p.id === value ? "opacity-100" : "opacity-0")} />
                  {labelFor(p)}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
