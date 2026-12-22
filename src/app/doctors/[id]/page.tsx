"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { DOCTOR_PLACEHOLDER } from "@/lib/placeholder";
import { StarRating } from "@/components/dashboard/star-rating";
import { useAuth } from "@/context/auth-context";
import { formatMinutes, type Appointment, type Doctor, type DoctorSlot } from "@/types/medinest";

// useParams isn't available while prerendering; the booking UI streams in behind Suspense
export default function DoctorBookingPage() {
  return (
    <Suspense fallback={<DoctorBookingFallback />}>
      <DoctorBookingContent />
    </Suspense>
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

  if (!doctor) return <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">Loading specialist...</div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="rounded-2xl border p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
        <img src={doctor.avatarUrl || DOCTOR_PLACEHOLDER} alt={doctor.name} className="h-20 w-20 rounded-2xl object-cover bg-muted" />
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{doctor.name}</h1>
          <p className="text-sm text-muted-foreground">{doctor.specialization} • {doctor.department}</p>
          <div className="flex items-center gap-1.5">
            <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
            <span className="text-sm font-semibold">{doctor.rating.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">
              {doctor.reviewCount > 0 ? `• ${doctor.reviewCount} patient ratings` : "• No ratings yet"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{doctor.clinicName}, {doctor.city} • License #{doctor.licenseNumber}</p>
          <p className="text-sm font-semibold text-teal-600 pt-1">Consultation Fee: ৳{doctor.fee}</p>
        </div>
      </div>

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

      <div className="rounded-2xl border p-6 space-y-5">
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