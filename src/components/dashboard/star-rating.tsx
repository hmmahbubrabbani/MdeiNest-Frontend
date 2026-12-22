"use client";

import { useState } from "react";
import { Star } from "lucide-react";

/** Interactive 1–5 star picker used to rate a completed consultation. */
export function StarRating({
  value,
  disabled,
  onPick,
}: {
  value?: number | null;
  disabled?: boolean;
  onPick: (stars: number) => void;
}) {
  const [hover, setHover] = useState(0);
  const active = hover || value || 0;

  return (
    <span
      className="inline-flex items-center gap-0.5"
      onMouseLeave={() => setHover(0)}
      role="radiogroup"
      aria-label="Rate this consultation"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          disabled={disabled}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onClick={() => onPick(n)}
          className="rounded p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Star
            className={`h-4 w-4 ${
              n <= active ? "fill-amber-500 text-amber-500" : "text-muted-foreground"
            }`}
          />
        </button>
      ))}
    </span>
  );
}
