"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, FileText, XCircle } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { RoleGuard } from "@/components/auth/role-guard";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { downloadConsultationNotes, downloadPaymentReceipt } from "@/lib/invoice";
import { formatMinutes, type Appointment, type PaymentTransaction } from "@/types/medinest";

export default function PatientDashboardPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [tab, setTab] = useState<"ALL" | "UPCOMING" | "COMPLETED">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [apptRes, payRes] = await Promise.all([
      apiFetch<{ appointments: Appointment[] }>("/appointments/mine"),
      apiFetch<{ payments: PaymentTransaction[] }>("/payments/mine"),
    ]);
    setAppointments(apptRes.appointments ?? []);
    setPayments(payRes.payments ?? []);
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
      toast.success("Pending appointment cancelled.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel appointment");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <RoleGuard allowedRoles={["USER"]}>
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Patient Dashboard</h1>
            <p className="text-sm text-muted-foreground">Track consultations, download receipts, and manage pending bookings.</p>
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

        {/* My Appointments */}
        <section id="appointments" className="space-y-3">
          <h2 className="text-lg font-semibold">My Appointments</h2>
          {filteredAppointments.length === 0 ? (
            <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">No appointments in this view.</div>
          ) : (
            filteredAppointments.map((appt) => {
              const canCancel = appt.status === "PENDING_PAYMENT" && appt.paymentStatus !== "PAID";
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
                </tr>
              </thead>
              <tbody>
                {payments.map((tx) => (
                  <tr key={tx._id} className="border-b last:border-b-0">
                    <td className="p-3 font-mono text-xs">{tx.tranId}</td>
                    <td className="p-3">{tx.gateway}</td>
                    <td className="p-3">{tx.doctorName || "Specialist"}</td>
                    <td className="p-3 font-medium">৳{tx.amount}</td>
                    <td className="p-3"><StatusBadge value={tx.status} /></td>
                    <td className="p-3 text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No transactions recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </RoleGuard>
  );
}