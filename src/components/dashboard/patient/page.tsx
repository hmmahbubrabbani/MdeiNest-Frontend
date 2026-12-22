"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Download, FileText, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { RoleGuard } from "@/components/auth/role-guard";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { RateDoctorForm, ReadOnlyStars } from "@/components/appointments/rate-doctor-form";
import { DOCTOR_PLACEHOLDER } from "@/lib/placeholder";
import { downloadConsultationNotes, downloadPaymentReceipt } from "@/lib/invoice";
import { displayDoctorRating, formatMinutes, type Appointment, type Doctor, type PaymentTransaction } from "@/types/medinest";

export default function PatientDashboardPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [saved, setSaved] = useState<Doctor[]>([]);
  const [tab, setTab] = useState<"ALL" | "UPCOMING" | "COMPLETED">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  // Completed visit whose rating form is open for editing (rated visits)
  const [editingRatingId, setEditingRatingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [apptRes, payRes, wishRes] = await Promise.all([
      apiFetch<{ appointments: Appointment[] }>("/appointments/mine"),
      apiFetch<{ payments: PaymentTransaction[] }>("/payments/mine"),
      // Wishlist failures shouldn't take the whole dashboard down
      apiFetch<{ doctors: Doctor[] }>("/doctors/wishlist").catch(() => ({ doctors: [] as Doctor[] })),
    ]);
    setAppointments(apptRes.appointments ?? []);
    setPayments(payRes.payments ?? []);
    setSaved(wishRes.doctors ?? []);
  }, []);

  useEffect(() => {
    void loadData().catch((err) =>
      toast.error(err instanceof Error ? err.message : "Failed to load patient records")
    );
  }, [loadData]);

  const filteredAppointments = useMemo(() => {
    if (tab === "UPCOMING") {
      return appointments.filter((a) => ["PENDING_PAYMENT", "CONFIRMED", "IN_PROGRESS"].includes(a.status));
    }
    if (tab === "COMPLETED") {
      return appointments.filter((a) => ["COMPLETED", "CANCELLED"].includes(a.status));
    }
    return appointments;
  }, [appointments, tab]);

  const handleCancel = async (appointmentId: string) => {
    setBusyId(appointmentId);
    try {
      await apiFetch(`/appointments/${appointmentId}/cancel`, { method: "PATCH" });
      toast.success("Appointment cancelled.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel appointment");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveSaved = async (doctorId: string) => {
    try {
      const res = await apiFetch<{ saved: boolean }>(`/doctors/${doctorId}/wishlist`, { method: "POST" });
      if (!res.saved) {
        setSaved((prev) => prev.filter((doc) => doc._id !== doctorId));
      }
      toast.success("Removed from Saved Specialists");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update saved specialists");
    }
  };

  // Completed visits the patient hasn't scored yet — surfaced as a prompt
  const unratedVisits = useMemo(
    () => appointments.filter((a) => a.status === "COMPLETED" && !a.rating),
    [appointments]
  );

  // Receipt lookup for a transaction row (payments reference their appointment)
  const receiptFor = (tx: PaymentTransaction) =>
    appointments.find((appt) => appt._id === tx.appointmentId);

  return (
    <RoleGuard allowedRoles={["USER"]}>
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Patient Dashboard</h1>
            <p className="text-sm text-muted-foreground">Track consultations, download receipts, manage bookings, and revisit saved specialists.</p>
          </div>
          <div className="flex gap-2">
            {(["ALL", "UPCOMING", "COMPLETED"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium border ${
                  tab === key ? "bg-teal-600 text-white border-teal-600" : "hover:bg-muted"
                }`}
              >
                {key === "ALL" ? "All" : key === "UPCOMING" ? "Upcoming" : "Completed & Cancelled"}
              </button>
            ))}
          </div>
        </div>

        {/* Rate Your Visits — prompt for completed consultations not yet scored */}
        {unratedVisits.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-amber-300 bg-amber-500/10 p-5">
            <div>
              <h2 className="text-lg font-semibold">Rate Your Visits</h2>
              <p className="text-xs text-muted-foreground">
                Share feedback for consultations you&apos;ve completed — it helps your specialist and other patients.
              </p>
            </div>
            {unratedVisits.map((appt) => (
              <div
                key={appt._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background/70 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium">{appt.doctorName || "Specialist"}</p>
                  <p className="text-xs text-muted-foreground">
                    {appt.department || "General"} • {appt.date} ({formatMinutes(appt.startMinutes)} – {formatMinutes(appt.endMinutes)})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Your score</span>
                  <RateDoctorForm appointmentId={appt._id} onSaved={loadData} compact />
                </div>
              </div>
            ))}
          </section>
        )}

        {/* My Appointments */}
        <section id="appointments" className="space-y-3">
          <h2 className="text-lg font-semibold">My Appointments</h2>
          {filteredAppointments.length === 0 ? (
            <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">No appointments in this view.</div>
          ) : (
            filteredAppointments.map((appt) => {
              const canCancel =
                ["PENDING_PAYMENT", "CONFIRMED"].includes(appt.status) && appt.paymentStatus !== "PAID";
              return (
                <div key={appt._id} className="rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{appt.doctorName || "Specialist"}</p>
                      <StatusBadge value={appt.status} />
                      <StatusBadge value={appt.paymentStatus} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {appt.department || "General"} • {appt.date} ({formatMinutes(appt.startMinutes)} – {formatMinutes(appt.endMinutes)}) • ৳{appt.fee}
                    </p>
                    {appt.prescription && (
                      <p className="text-xs text-teal-700 dark:text-teal-300">Prescription: {appt.prescription}</p>
                    )}
                    {["PENDING_PAYMENT", "CONFIRMED", "IN_PROGRESS"].includes(appt.status) && (
                      <p className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                        <Star className="h-3.5 w-3.5" />
                        Rating available after the visit completes
                      </p>
                    )}
                    {appt.status === "COMPLETED" && (
                      <div className="space-y-2 pt-1">
                        {appt.rating ? (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-medium text-muted-foreground">Your rating</span>
                              <ReadOnlyStars value={appt.rating} />
                              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                                {appt.rating}.0 / 5.0
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingRatingId(editingRatingId === appt._id ? null : appt._id)
                                }
                                className="text-xs font-medium text-teal-700 underline-offset-2 hover:underline dark:text-teal-300"
                              >
                                {editingRatingId === appt._id ? "Cancel" : "Update rating"}
                              </button>
                            </div>
                            {appt.review ? (
                              <p className="text-xs text-muted-foreground">&ldquo;{appt.review}&rdquo;</p>
                            ) : null}
                            {editingRatingId === appt._id && (
                              <RateDoctorForm
                                appointmentId={appt._id}
                                initialRating={appt.rating}
                                initialReview={appt.review}
                                onSaved={async () => {
                                  await loadData();
                                  setEditingRatingId(null);
                                }}
                              />
                            )}
                          </>
                        ) : (
                          <RateDoctorForm appointmentId={appt._id} onSaved={loadData} />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {appt.paymentStatus === "PAID" && (
                      <button
                        type="button"
                        onClick={() => downloadPaymentReceipt(appt)}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                      >
                        <Download className="h-3.5 w-3.5" /> Receipt
                      </button>
                    )}
                    {(appt.prescription || appt.consultationNotes) && (
                      <button
                        type="button"
                        onClick={() => downloadConsultationNotes(appt)}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                      >
                        <FileText className="h-3.5 w-3.5" /> Notes & Rx
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyId === appt._id}
                        onClick={() => handleCancel(appt._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> {busyId === appt._id ? "Cancelling..." : "Cancel"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Payment History */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Payment History</h2>
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="p-3">Transaction ID</th>
                  <th className="p-3">Gateway</th>
                  <th className="p-3">Specialist</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((tx) => {
                  const receipt = receiptFor(tx);
                  return (
                    <tr key={tx._id} className="border-b last:border-b-0">
                      <td className="p-3 font-mono text-xs">{tx.tranId}</td>
                      <td className="p-3">{tx.gateway}</td>
                      <td className="p-3">{tx.doctorName || "Specialist"}</td>
                      <td className="p-3 font-medium">৳{tx.amount}</td>
                      <td className="p-3"><StatusBadge value={tx.status} /></td>
                      <td className="p-3 text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleDateString()}</td>
                      <td className="p-3">
                        {tx.status === "PAID" && receipt ? (
                          <button
                            type="button"
                            onClick={() => downloadPaymentReceipt(receipt)}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                          >
                            <Download className="h-3.5 w-3.5" /> Receipt
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {payments.length === 0 && (
                  <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No transactions recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Saved Specialists / Wishlist */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Saved Specialists</h2>
            <Link href="/doctors" className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-300">
              Browse more specialists →
            </Link>
          </div>
          {saved.length === 0 ? (
            <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">
              No saved specialists yet — tap the bookmark on any specialist to keep them here for quick booking.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((doc) => (
                <div key={doc._id} className="flex flex-col justify-between gap-3 rounded-2xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={doc.avatarUrl || DOCTOR_PLACEHOLDER}
                        alt={doc.name}
                        className="h-12 w-12 rounded-xl object-cover bg-muted"
                      />
                      <div>
                        <p className="text-sm font-semibold">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">{doc.department} • {doc.city}</p>
                        <p className="text-xs text-muted-foreground">{doc.clinicName}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSaved(doc._id)}
                      aria-label="Remove from saved specialists"
                      className="rounded-lg border p-2 hover:bg-muted"
                    >
                      <Bookmark className="h-4 w-4 fill-teal-600 text-teal-600" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between border-t pt-3 text-sm">
                    <span className="font-semibold">৳{doc.fee}</span>
                    <span className="flex items-center gap-1 text-amber-500">
                      <Star className="h-4 w-4 fill-current" /> {(displayDoctorRating(doc).avg ?? 0).toFixed(1)}
                    </span>
                    <Link
                      href={`/doctors/${doc._id}`}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
                    >
                      Book
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </RoleGuard>
  );
}