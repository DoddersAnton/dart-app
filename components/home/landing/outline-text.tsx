"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Truly transparent outline type. CSS -webkit-text-stroke traces the
 * overlapping contours inside variable/system font glyphs, which shows as
 * broken lines through letters. Here an SVG mask keeps only the *outer* half of
 * a double-width stroke (the fill covers the inner half and any internal
 * contours), so the outline is clean over any background — including the 3D
 * board as it moves behind the text.
 *
 * The real text stays in the DOM (transparent) for layout, selection and
 * screen readers; the SVG draws on top using the same inherited font metrics.
 */
export function OutlineText({
  text,
  strokeWidth = 1.5,
  color = "rgb(255 255 255 / 0.9)",
  className,
}: {
  text: string;
  strokeWidth?: number;
  color?: string;
  className?: string;
}) {
  const id = `outline-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <span className={cn("relative inline-block whitespace-nowrap", className)}>
      <span className="text-transparent">{text}</span>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <mask id={id} maskUnits="userSpaceOnUse" x="-10%" y="-50%" width="120%" height="200%">
          <text
            x="0"
            y="50%"
            dominantBaseline="central"
            fill="black"
            stroke="white"
            strokeWidth={strokeWidth * 2}
            strokeLinejoin="round"
            paintOrder="stroke"
            style={{ font: "inherit", letterSpacing: "inherit" }}
          >
            {text}
          </text>
        </mask>
        <rect x="-10%" y="-50%" width="120%" height="200%" fill={color} mask={`url(#${id})`} />
      </svg>
    </span>
  );
}
