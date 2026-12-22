"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, History, Pencil, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { RoleGuard } from "@/components/auth/role-guard";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { downloadConsultationNotes } from "@/lib/invoice";
import { formatMinutes, type Appointment, type DoctorApplication, type DoctorSlot } from "@/types/medinest";

interface MonthlyVolume {
  month: string;
  appointments: number;
  revenue: number;
}

interface DoctorRating {
  doctorId: string;
  doctorName: string;
  department: string;
  avgRating: number;
  ratings: number;
}

interface OperatorAnalytics {
  totalRevenue: number;
  totalAppointments: number;
  avgRating: number;
  monthlyVolume: MonthlyVolume[];
  doctorRatings: DoctorRating[];
}

// Fallback list shown until the live categories arrive (and if that request fails)
const FALLBACK_DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

/** Minutes-of-day -> <input type="time"> value (24h HH:MM). */
function toTimeInput(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const h = String(Math.floor(normalized / 60)).padStart(2, "0");
  const m = String(normalized % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** <input type="time"> value -> minutes-of-day, or null when unparsable. */
function fromTimeInput(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours > 23 || mins > 59) return null;
  return hours * 60 + mins;
}

export default function OperatorDashboardPage() {
  const [stats, setStats] = useState<OperatorAnalytics>({
    totalRevenue: 0,
    totalAppointments: 0,
    avgRating: 0,
    monthlyVolume: [],
    doctorRatings: [],
  });
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [queue, setQueue] = useState<Appointment[]>([]);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  // undefined = loading, null = no profile yet (needs setup)
  const [doctor, setDoctor] = useState<DoctorApplication | null | undefined>(undefined);

  const [profileForm, setProfileForm] = useState({
    name: "",
    department: "General Medicine",
    specialization: "",
    licenseNumber: "",
    licenseDocumentUrl: "",
    city: "",
    clinicName: "",
    experienceYears: 0,
    fee: 1000,
  });

  const [slotForm, setSlotForm] = useState({
    date: "",
    startMinutes: 600,
    endMinutes: 630,
    fee: 1200,
    mode: "ONLINE" as "ONLINE" | "IN_PERSON",
  });

  const [drafts, setDrafts] = useState<Record<string, { prescription: string; notes: string; attended: boolean }>>({});
  // Appointment id whose patient history panel is expanded
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>(FALLBACK_DEPARTMENTS);

  const loadAll = useCallback(async () => {
    const [statsRes, slotsRes, queueRes, profileRes] = await Promise.all([
      apiFetch<OperatorAnalytics>("/analytics/operator"),
      apiFetch<{ slots: DoctorSlot[] }>("/slots/mine"),
      apiFetch<{ appointments: Appointment[] }>("/appointments/queue"),
      apiFetch<{ doctor: DoctorApplication | null }>("/doctors/mine"),
    ]);
    setStats(statsRes);
    setSlots(slotsRes.slots ?? []);
    setDoctor(profileRes.doctor);
    const items = queueRes.appointments ?? [];
    setQueue(items);
    setDrafts((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (!next[item._id]) {
          next[item._id] = {
            prescription: item.prescription ?? "",
            notes: item.consultationNotes ?? "",
            attended: item.status === "IN_PROGRESS" || item.status === "COMPLETED",
          };
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    void loadAll().catch((err) =>
      toast.error(err instanceof Error ? err.message : "Failed to load operator dashboard")
    );
  }, [loadAll]);

  // Platform categories are managed by admins — keep the profile form in sync
  useEffect(() => {
    apiFetch<{ departments: string[] }>("/departments")
      .then((res) => {
        if (Array.isArray(res.departments) && res.departments.length > 0) setDepartments(res.departments);
      })
      .catch(() => {}); // keep FALLBACK_DEPARTMENTS
  }, []);

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (slotForm.endMinutes <= slotForm.startMinutes) {
      toast.error("End time must be after start time.");
      return;
    }
    try {
      if (editingSlotId) {
        await apiFetch(`/slots/${editingSlotId}`, { method: "PATCH", body: JSON.stringify(slotForm) });
        toast.success("Slot updated.");
        setEditingSlotId(null);
      } else {
        await apiFetch("/slots", { method: "POST", body: JSON.stringify(slotForm) });
        toast.success("Slot created.");
      }
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Slot overlap or save error");
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/doctors/profile", { method: "POST", body: JSON.stringify(profileForm) });
      toast.success("Profile created — pending admin approval.");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create profile");
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      await apiFetch(`/slots/${slotId}`, { method: "DELETE" });
      toast.success("Slot removed.");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cannot remove booked slot");
    }
  };

  const handleProgress = async (appt: Appointment, nextStatus: "IN_PROGRESS" | "COMPLETED") => {
    const draft = drafts[appt._id] ?? { prescription: "", notes: "", attended: true };
    try {
      await apiFetch(`/appointments/${appt._id}/progress`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          attended: true,
          prescription: draft.prescription,
          consultationNotes: draft.notes,
        }),
      });
      toast.success(`Appointment marked ${nextStatus.replace("_", " ")}.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update appointment");
    }
  };

  const handleAttendance = async (appt: Appointment) => {
    try {
      // Attendance on its own — no status transition, so it works from any active state
      await apiFetch(`/appointments/${appt._id}/progress`, {
        method: "PATCH",
        body: JSON.stringify({ attended: !appt.attended }),
      });
      toast.success(appt.attended ? "Attendance cleared." : "Patient marked as attended.");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update attendance");
    }
  };

  return (
    <RoleGuard allowedRoles={["OPERATOR"]}>
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
        <div>
          <h1 className="text-2xl font-bold">Specialist / Operator Dashboard</h1>
          <p className="text-sm text-muted-foreground">Doctor ID, clinic affiliation, and name are automatically bound from your active session.</p>
        </div>

        {doctor === undefined ? (
          <p className="text-sm text-muted-foreground">Loading your profile…</p>
        ) : doctor === null ? (
          /* No doctor profile yet — onboarding form so slot creation can work */
          <section className="max-w-3xl rounded-2xl border p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Set Up Your Doctor Profile</h2>
              <p className="text-sm text-muted-foreground">
                Create your listing to start receiving bookings. An admin verifies your profile before it appears in
                the public catalog.
              </p>
            </div>
            <form onSubmit={handleCreateProfile} className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="Full name (e.g. Dr. Ayesha Rahman)"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <select
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                className="rounded-lg border bg-background px-3 py-2 text-sm"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input
                required
                value={profileForm.specialization}
                onChange={(e) => setProfileForm({ ...profileForm, specialization: e.target.value })}
                placeholder="Specialization (e.g. Interventional Cardiology)"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                required
                value={profileForm.licenseNumber}
                onChange={(e) => setProfileForm({ ...profileForm, licenseNumber: e.target.value })}
                placeholder="License number (e.g. BMDC-C-10241)"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="url"
                value={profileForm.licenseDocumentUrl}
                onChange={(e) => setProfileForm({ ...profileForm, licenseDocumentUrl: e.target.value })}
                placeholder="License document URL (optional, e.g. link to your certificate)"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                required
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                placeholder="City (e.g. Dhaka)"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                required
                value={profileForm.clinicName}
                onChange={(e) => setProfileForm({ ...profileForm, clinicName: e.target.value })}
                placeholder="Clinic / hospital name"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min={0}
                max={60}
                value={profileForm.experienceYears}
                onChange={(e) => setProfileForm({ ...profileForm, experienceYears: Number(e.target.value) })}
                placeholder="Years of experience"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min={0}
                value={profileForm.fee}
                onChange={(e) => setProfileForm({ ...profileForm, fee: Number(e.target.value) })}
                placeholder="Consultation fee (৳)"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 sm:col-span-2"
              >
                Create Profile
              </button>
            </form>
          </section>
        ) : (
          <>
            {doctor.verificationStatus === "PENDING" && (
              <div className="rounded-xl border border-amber-300 bg-amber-500/10 px-4 py-3 text-sm text-amber-700">
                Your profile is <strong>pending admin approval</strong>. You can create slots and manage your queue
                right away — your listing appears in the public catalog once an admin approves it.
              </div>
            )}
            {doctor.verificationStatus === "REJECTED" && (
              <div className="rounded-xl border border-rose-300 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
                Your profile was rejected by an administrator. Please update your details or contact support.
              </div>
            )}

        {/* Analytics & Earnings */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border p-5"><p className="text-xs text-muted-foreground">Total Revenue</p><p className="text-2xl font-bold text-teal-600">৳{stats.totalRevenue}</p></div>
          <div className="rounded-2xl border p-5"><p className="text-xs text-muted-foreground">Total Appointments</p><p className="text-2xl font-bold">{stats.totalAppointments}</p></div>
          <div className="rounded-2xl border p-5"><p className="text-xs text-muted-foreground">Patient Feedback Score</p><p className="text-2xl font-bold">{stats.avgRating.toFixed(1)} / 5.0</p></div>
        </section>

        {/* Average Patient Rating per Doctor */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Average Patient Rating per Doctor</h2>
          {stats.doctorRatings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No patient ratings yet.</p>
          ) : (
            <div className="divide-y rounded-2xl border">
              {stats.doctorRatings.map((doc) => (
                <div key={doc.doctorId} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{doc.doctorName}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.department} • {doc.ratings} rating{doc.ratings === 1 ? "" : "s"}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{doc.avgRating.toFixed(1)} / 5.0</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Monthly Appointment Volume */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Monthly Appointment Volume</h2>
          {stats.monthlyVolume.length === 0 ? (
            <p className="text-sm text-muted-foreground">No appointments yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Month</th>
                    <th className="px-4 py-2.5 font-medium">Appointments</th>
                    <th className="px-4 py-2.5 font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.monthlyVolume.map((m) => (
                    <tr key={m.month} className="border-b last:border-0">
                      <td className="px-4 py-2.5">{m.month}</td>
                      <td className="px-4 py-2.5">{m.appointments}</td>
                      <td className="px-4 py-2.5">৳{m.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Manage Schedule & Slots */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{editingSlotId ? "Edit Consultation Slot" : "Create Consultation Slot"}</h2>
          <form onSubmit={handleSaveSlot} className="rounded-2xl border p-5 grid gap-3 sm:grid-cols-6">
            <input required type="date" value={slotForm.date} onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
            <input
              required
              type="time"
              title="Start time"
              aria-label="Start time"
              value={toTimeInput(slotForm.startMinutes)}
              onChange={(e) => {
                const mins = fromTimeInput(e.target.value);
                if (mins !== null) setSlotForm({ ...slotForm, startMinutes: mins });
              }}
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              required
              type="time"
              title="End time"
              aria-label="End time"
              value={toTimeInput(slotForm.endMinutes)}
              onChange={(e) => {
                const mins = fromTimeInput(e.target.value);
                if (mins !== null) setSlotForm({ ...slotForm, endMinutes: mins });
              }}
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input required type="number" min={0} value={slotForm.fee} onChange={(e) => setSlotForm({ ...slotForm, fee: Number(e.target.value) })} placeholder="Fee (৳)" className="rounded-lg border px-3 py-2 text-sm" />
            <select value={slotForm.mode} onChange={(e) => setSlotForm({ ...slotForm, mode: e.target.value as "ONLINE" | "IN_PERSON" })} className="rounded-lg border px-3 py-2 text-sm bg-background">
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON">In-Person</option>
            </select>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white">
                {editingSlotId ? "Update" : "Add"}
              </button>
              {editingSlotId && (
                <button type="button" onClick={() => setEditingSlotId(null)} className="rounded-lg border px-2 text-xs">
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {slots.map((slot) => (
              <div key={slot._id} className="rounded-xl border p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{slot.date} • {slot.mode.replace("_", " ")}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatMinutes(slot.startMinutes)} – {formatMinutes(slot.endMinutes)} • ৳{slot.fee} • {slot.status}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSlotId(slot._id);
                      setSlotForm({
                        date: slot.date,
                        startMinutes: slot.startMinutes,
                        endMinutes: slot.endMinutes,
                        fee: slot.fee,
                        mode: slot.mode,
                      });
                    }}
                    className="rounded-lg border p-2 hover:bg-muted"
                    aria-label="Edit slot"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={slot.status === "BOOKED"}
                    onClick={() => handleDeleteSlot(slot._id)}
                    className="rounded-lg border p-2 text-rose-600 hover:bg-rose-500/10 disabled:opacity-40"
                    aria-label="Delete slot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* My Patients Queue */}
        <section id="queue" className="space-y-4">
          <h2 className="text-lg font-semibold">My Patients Queue</h2>
          {queue.map((item) => {
            const draft = drafts[item._id] ?? { prescription: "", notes: "", attended: false };
            // Most recent first; scoped to this patient's visits with this specialist
            const priorVisits = queue
              .filter((visit) => visit.patientId === item.patientId && visit._id !== item._id)
              .reverse();
            const isHistoryOpen = historyFor === item._id;
            const canStart = item.status === "CONFIRMED";
            const canComplete = item.status === "IN_PROGRESS";
            const isCancelled = item.status === "CANCELLED";
            return (
              <div key={item._id} className="rounded-2xl border p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{item.patientName || "Patient"} • {item.date} ({formatMinutes(item.startMinutes)})</p>
                    <p className="text-xs text-muted-foreground">Symptoms / History: {item.symptoms || "None provided"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={item.status} />
                    <button
                      type="button"
                      onClick={() => downloadConsultationNotes(item)}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs"
                    >
                      <FileText className="h-3.5 w-3.5" /> Download Notes
                    </button>
                  </div>
                </div>

                {/* Patient medical history / symptom logs */}
                <div>
                  <button
                    type="button"
                    onClick={() => setHistoryFor(isHistoryOpen ? null : item._id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
                  >
                    <History className="h-3.5 w-3.5" />
                    {isHistoryOpen ? "Hide patient history" : `View patient history (${priorVisits.length})`}
                  </button>
                  {isHistoryOpen && (
                    <div className="mt-2 divide-y rounded-xl border bg-muted/30">
                      {priorVisits.length === 0 ? (
                        <p className="px-3 py-2.5 text-xs text-muted-foreground">
                          No prior visits with you on record for this patient.
                        </p>
                      ) : (
                        priorVisits.map((visit) => (
                          <div key={visit._id} className="space-y-1 px-3 py-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium">
                                {visit.date} • {formatMinutes(visit.startMinutes)} • {visit.mode.replace("_", " ")}
                              </span>
                              <StatusBadge value={visit.status} />
                            </div>
                            <p className="text-muted-foreground">
                              Symptoms: {visit.symptoms || "None recorded"}
                            </p>
                            {visit.prescription ? (
                              <p className="text-muted-foreground">Rx: {visit.prescription}</p>
                            ) : null}
                            {visit.consultationNotes ? (
                              <p className="text-muted-foreground">Notes: {visit.consultationNotes}</p>
                            ) : null}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <textarea
                    rows={2}
                    placeholder="Digital prescription (medications, dosage, duration)"
                    value={draft.prescription}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [item._id]: { ...draft, prescription: e.target.value } }))
                    }
                    className="rounded-lg border p-2.5 text-sm"
                  />
                  <textarea
                    rows={2}
                    placeholder="Clinical consultation notes & follow-up instructions"
                    value={draft.notes}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [item._id]: { ...draft, notes: e.target.value } }))
                    }
                    className="rounded-lg border p-2.5 text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAttendance(item)}
                    disabled={isCancelled}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-40 ${
                      item.attended ? "border-teal-500 text-teal-700" : ""
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {item.attended ? "Attended" : "Mark Attendance"}
                  </button>

                  {canStart && (
                    <button
                      type="button"
                      onClick={() => handleProgress(item, "IN_PROGRESS")}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Start Consultation (In-Progress)
                    </button>
                  )}

                  {canComplete && (
                    <button
                      type="button"
                      onClick={() => handleProgress(item, "COMPLETED")}
                      className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
                    >
                      Complete & Issue Rx
                    </button>
                  )}

                  {item.status === "PENDING_PAYMENT" && (
                    <span className="inline-flex items-center rounded-lg border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
                      Awaiting payment — progress unlocks once the booking is confirmed.
                    </span>
                  )}

                  {item.status === "COMPLETED" && (
                    <span className="inline-flex items-center rounded-lg border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
                      Consultation completed.
                    </span>
                  )}

                  {isCancelled && (
                    <span className="inline-flex items-center rounded-lg border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
                      Cancelled appointment.
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
          </>
        )}
      </div>
    </RoleGuard>
  );
}