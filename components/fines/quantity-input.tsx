"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

// Whole-number stepper. The text can be cleared and retyped freely; an empty or
// invalid value falls back to `min` when the field loses focus.
export default function QuantityInput({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled,
}: {
  value: number | undefined;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  const [text, setText] = useState(String(value ?? min));

  // Follow external changes (e.g. form reset) without fighting the user's typing.
  useEffect(() => {
    if (value !== undefined && String(value) !== text) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const commit = (n: number) => {
    const clamped = Math.min(max, Math.max(min, Math.trunc(n)));
    setText(String(clamped));
    onChange(clamped);
  };

  const current = Number(text) || min;

  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0"
        disabled={disabled || current <= min} onClick={() => commit(current - 1)} aria-label="Decrease quantity">
        <Minus className="h-4 w-4" />
      </Button>
      <Input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        className="h-9 w-16 text-center tabular-nums"
        value={text}
        disabled={disabled}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const digits = e.currentTarget.value.replace(/\D/g, "");
          setText(digits);
          if (digits !== "") onChange(Math.min(max, Math.max(min, Number(digits))));
        }}
        onBlur={() => commit(text === "" ? min : Number(text))}
      />
      <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0"
        disabled={disabled || current >= max} onClick={() => commit(current + 1)} aria-label="Increase quantity">
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
