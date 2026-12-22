"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Calendar, Share2, Star } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { AuthGuard } from "@/components/auth/auth-guard";
import { DOCTOR_PLACEHOLDER } from "@/lib/placeholder";
import { StarRating } from "@/components/dashboard/star-rating";
import { useAuth } from "@/context/auth-context";
import { displayDoctorRating, formatMinutes, type Appointment, type Doctor, type DoctorSlot } from "@/types/medinest";

// useParams isn't available while prerendering; the booking UI streams in behind Suspense
export default function DoctorBookingPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<DoctorBookingFallback />}>
        <DoctorBookingContent />
      </Suspense>
    </AuthGuard>
  );
}

function DoctorBookingFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">Loading specialist...</div>
  );
}

function DoctorBookingContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [symptoms, setSymptoms] = useState("");
  const [booking, setBooking] = useState(false);
  // The signed-in patient's own completed visits with this specialist (if any)
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [ratingBusy, setRatingBusy] = useState(false);

  useEffect(() => {
    apiFetch<{ doctor: Doctor }>(`/doctors/${id}`).then((r) => setDoctor(r.doctor)).catch(() => {});
    apiFetch<{ slots: DoctorSlot[] }>(`/slots?doctorId=${id}&status=OPEN`)
      .then((r) => setSlots(r.slots ?? []))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ appointments: Appointment[] }>("/appointments/mine")
      .then((r) => setMyAppointments(r.appointments ?? []))
      .catch(() => {});
  }, [id, user]);

  // Derived so signing out hides the block without a synchronous setState in the effect
  const myVisit = useMemo(() => {
    if (!user) return null;
    return myAppointments.find((a) => a.doctorId === id && a.status === "COMPLETED") ?? null;
  }, [user, myAppointments, id]);

  const handleRate = async (stars: number) => {
    if (!myVisit) return;
    setRatingBusy(true);
    try {
      await apiFetch(`/appointments/${myVisit._id}/rating`, {
        method: "PATCH",
        body: JSON.stringify({ rating: stars }),
      });
      toast.success(`Thanks — you rated this visit ${stars} star${stars > 1 ? "s" : ""}.`);
      setMyAppointments((prev) =>
        prev.map((a) => (a._id === myVisit._id ? { ...a, rating: stars } : a))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your rating");
    } finally {
      setRatingBusy(false);
    }
  };

  const handleBookAndPay = async () => {
    if (!user) {
      toast.error("Please log in first to book an appointment.");
      router.push("/login");
      return;
    }
    if (!selectedSlotId) {
      toast.error("Select an available time slot.");
      return;
    }

    setBooking(true);
    try {
      const bookingRes = await apiFetch<{ appointment: { _id: string } }>("/appointments", {
        method: "POST",
        body: JSON.stringify({ slotId: selectedSlotId, symptoms }),
      });

      const payRes = await apiFetch<{ paymentUrl: string }>("/payments/stripe/create-session", {
        method: "POST",
        body: JSON.stringify({ appointmentId: bookingRes.appointment._id }),
      });

      window.location.href = payRes.paymentUrl;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking failed");
      setBooking(false);
    }
  };

  // Native share sheet where available, otherwise copy the profile link
  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: doctor?.name ?? "MediNest specialist", url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return; // user closed the sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Profile link copied to clipboard.");
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  const scrollToSlots = () => {
    document.getElementById("slots")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!doctor) return <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">Loading specialist...</div>;

  // Real patient aggregates when present, seeded catalog values otherwise
  const ratingSummary = displayDoctorRating(doctor);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-teal-600">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/doctors" className="hover:text-teal-600">Doctors</Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">{doctor.name}</span>
      </nav>

      {/* Specialist profile header */}
      <section className="rounded-2xl border bg-background p-6">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-start">
          {/* Photo with appointment badge */}
          <div className="relative w-fit shrink-0">
            <img
              src={doctor.avatarUrl || DOCTOR_PLACEHOLDER}
              alt={doctor.name}
              className="h-44 w-40 rounded-2xl border bg-muted object-cover"
            />
            <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-teal-600 px-3.5 py-1 text-[11px] font-medium text-white shadow-sm">
              Appointment
            </span>
          </div>

          {/* Name, specialty tag, stats, workplace */}
          <div className="min-w-0 flex-1 space-y-4">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold sm:text-3xl">{doctor.name}</h1>
              <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
              <span className="inline-block bg-teal-600 py-1 pl-3 pr-5 text-xs font-medium text-white [clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_50%,calc(100%_-_10px)_100%,0_100%)]">
                {doctor.department}
              </span>
            </div>

            {/* Experience / BMDC / Rating with dividers */}
            <div className="flex flex-wrap gap-y-3">
              <div className="space-y-0.5 pr-5 sm:border-r sm:border-border">
                <p className="text-xs text-muted-foreground">Total Experience</p>
                <p className="text-sm font-bold">{doctor.experienceYears}+ Years</p>
              </div>
              <div className="space-y-0.5 pr-5 sm:border-r sm:border-border sm:pl-5">
                <p className="text-xs text-muted-foreground">BMDC Number</p>
                <p className="text-sm font-bold">{doctor.licenseNumber}</p>
              </div>
              <div className="space-y-0.5 sm:pl-5">
                <p className="text-xs text-muted-foreground">Total Rating</p>
                <p className="flex items-center gap-1 text-sm font-bold">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {(ratingSummary.avg ?? 0).toFixed(1)} ({ratingSummary.count})
                </p>
              </div>
            </div>

            <p className="text-sm">
              <span className="text-muted-foreground">Working in </span>
              <span className="font-medium">{doctor.clinicName}, {doctor.city}</span>
            </p>
          </div>

          {/* Share, consultation fee, booking CTA */}
          <div className="shrink-0 space-y-4 lg:w-52">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share this profile"
                className="rounded-full border p-2 text-muted-foreground transition-colors hover:border-teal-600 hover:text-teal-600"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1 text-center">
              <p className="text-sm font-semibold">Consultation Fee</p>
              <p>
                <span className="text-3xl font-bold text-teal-600">৳{doctor.fee}</span>{" "}
                <span className="text-xs text-muted-foreground">(Inc. VAT)</span>
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToSlots}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-teal-700"
            >
              <Calendar className="h-4 w-4" />
              Book Appointment
            </button>
          </div>
        </div>
      </section>

      {/* The patient's own feedback for a completed visit with this specialist */}
      {myVisit && (
        <div className="rounded-2xl border p-5 space-y-3">
          <div>
            <h2 className="text-lg font-semibold">Your Feedback</h2>
            <p className="text-xs text-muted-foreground">
              You consulted {doctor.name} on {myVisit.date}. Rate the visit — you can change your score anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StarRating value={myVisit.rating} disabled={ratingBusy} onPick={handleRate} />
            {myVisit.rating ? (
              <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
                {myVisit.rating}.0 / 5.0
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">Not rated yet</span>
            )}
          </div>
        </div>
      )}

      <div id="slots" className="scroll-mt-24 rounded-2xl border p-6 space-y-5">
        <h2 className="text-lg font-semibold">Available Slots</h2>
        {slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open slots currently available.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {slots.map((slot) => (
              <button
                key={slot._id}
                type="button"
                onClick={() => setSelectedSlotId(slot._id)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  selectedSlotId === slot._id ? "border-teal-600 bg-teal-500/10" : "hover:bg-muted/50"
                }`}
              >
                <p className="font-medium text-sm">{slot.date}</p>
                <p className="text-xs text-muted-foreground">
                  {formatMinutes(slot.startMinutes)} – {formatMinutes(slot.endMinutes)} • {slot.mode.replace("_", " ")}
                </p>
                <p className="text-xs font-semibold mt-1">৳{slot.fee}</p>
              </button>
            ))}
          </div>
        )}

        <textarea
          rows={3}
          placeholder="Briefly describe symptoms or questions for the doctor (optional)"
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
          className="w-full rounded-xl border p-3 text-sm"
        />

        <button
          disabled={booking || !selectedSlotId}
          onClick={handleBookAndPay}
          className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {booking ? "Redirecting to Stripe..." : "Confirm Slot & Pay with Stripe"}
        </button>
      </div>
    </div>
  );
}