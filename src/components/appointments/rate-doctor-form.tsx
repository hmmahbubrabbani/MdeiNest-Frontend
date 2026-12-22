"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { StarRating } from "@/components/dashboard/star-rating";

const REVIEW_MAX = 500;

interface RateDoctorFormProps {
  appointmentId: string;
  /** Called after a successful save so the parent can refresh its list. */
  onSaved: () => void | Promise<void>;
  /** Horizontal stars + button only, for compact prompt rows. */
  compact?: boolean;
  /** Prefill when editing a rating that was already submitted. */
  initialRating?: number | null;
  initialReview?: string;
}

/**
 * Patient-side feedback form for a COMPLETED visit: hover/click 1–5 star
 * selection (StarRating renders lucide's Star icons) plus an optional
 * 500-character review. Saves through PATCH /appointments/:id/rate, shows a
 * sonner toast, then hands control back via onSaved so the caller can reload.
 */
export function RateDoctorForm({
  appointmentId,
  onSaved,
  compact = false,
  initialRating = null,
  initialReview = "",
}: RateDoctorFormProps) {
  const [stars, setStars] = useState(initialRating ?? 0);
  const [review, setReview] = useState(initialReview);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      toast.error("Pick a star score first");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/appointments/${appointmentId}/rate`, {
        method: "PATCH",
        body: JSON.stringify({ rating: stars, review: review.trim() }),
      });
      toast.success(`Thanks — you rated this visit ${stars} star${stars > 1 ? "s" : ""}.`);
      try {
        await onSaved();
      } catch {
        // Save already succeeded — a failed refresh just leaves the list stale
      }
      setStars(initialRating ?? 0);
      setReview(initialReview);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your rating");
    } finally {
      setSubmitting(false);
    }
  };

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <StarRating value={stars} disabled={submitting} onPick={setStars} />
        <button
          type="submit"
          disabled={submitting || stars < 1}
          className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Submit"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Your score</span>
        <StarRating value={stars} disabled={submitting} onPick={setStars} />
      </div>
      <textarea
        value={review}
        onChange={(e) => setReview(e.target.value.slice(0, REVIEW_MAX))}
        maxLength={REVIEW_MAX}
        rows={2}
        placeholder="Share how the visit went (optional)"
        className="w-full rounded-lg border px-3.5 py-2 text-sm"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={submitting || stars < 1}
          className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Submit review"}
        </button>
        <span className="text-[11px] text-muted-foreground">
          {review.length}/{REVIEW_MAX}
        </span>
      </div>
    </form>
  );
}

/** Static star row for a visit that already carries a rating (read-only). */
export function ReadOnlyStars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${
            n <= value ? "fill-amber-500 text-amber-500" : "text-muted-foreground"
          }`}
        />
      ))}
    </span>
  );
}
