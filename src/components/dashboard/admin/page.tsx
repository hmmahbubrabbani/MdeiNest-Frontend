"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { RoleGuard } from "@/components/auth/role-guard";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  formatMinutes,
  type Appointment,
  type AdminUserRecord,
  type DepartmentRecord,
  type DoctorApplication,
  type PaymentTransaction,
  type SupportTicket,
  type TopSpecialtyStat,
} from "@/types/medinest";

interface AdminOverview {
  totalRevenue: number;
  totalUsers: number;
  activeAppointments: number;
  topSpecialties: TopSpecialtyStat[];
}

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview>({
    totalRevenue: 0,
    totalUsers: 0,
    activeAppointments: 0,
    topSpecialties: [],
  });
  const [doctors, setDoctors] = useState<DoctorApplication[]>([]);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  // Doctor row whose review request is in flight — blocks double-clicks
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [newDepartment, setNewDepartment] = useState("");
  const [deptBusy, setDeptBusy] = useState(false);

  const loadAdmin = useCallback(async () => {
    const [ovRes, docRes, usrRes, txRes, apptRes, deptRes, ticketRes] = await Promise.all([
      apiFetch<AdminOverview>("/analytics/admin"),
      apiFetch<{ doctors: DoctorApplication[] }>("/admin/doctors"),
      apiFetch<{ users: AdminUserRecord[] }>("/admin/users"),
      apiFetch<{ transactions: PaymentTransaction[] }>("/admin/transactions"),
      apiFetch<{ appointments: Appointment[] }>("/admin/appointments"),
      apiFetch<{ departments: DepartmentRecord[] }>("/admin/departments"),
      apiFetch<{ tickets: SupportTicket[] }>("/support/tickets"),
    ]);
    setOverview(ovRes);
    setDoctors(docRes.doctors ?? []);
    setUsers(usrRes.users ?? []);
    setTransactions(txRes.transactions ?? []);
    setAppointments(apptRes.appointments ?? []);
    setDepartments(deptRes.departments ?? []);
    setTickets(ticketRes.tickets ?? []);
  }, []);

  useEffect(() => {
    void loadAdmin().catch((err) =>
      toast.error(err instanceof Error ? err.message : "Failed to load admin console")
    );
  }, [loadAdmin]);

  const reviewDoctor = async (
    id: string,
    payload: { verificationStatus?: "APPROVED" | "REJECTED"; isVerified?: boolean; isSuspended?: boolean }
  ) => {
    setReviewingId(id);
    try {
      await apiFetch(`/admin/doctors/${id}/review`, { method: "PATCH", body: JSON.stringify(payload) });
      toast.success("Doctor listing updated.");
      await loadAdmin();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review update failed");
    } finally {
      setReviewingId(null);
    }
  };

  const updateUser = async (id: string, payload: { role?: AdminUserRecord["role"]; isSuspended?: boolean }) => {
    try {
      await apiFetch(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
      toast.success("User account updated.");
      await loadAdmin();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "User update failed");
    }
  };

  const updateTicketStatus = async (id: string, status: SupportTicket["status"]) => {
    try {
      await apiFetch(`/support/tickets/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      toast.success("Ticket status updated.");
      await loadAdmin();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ticket update failed");
    }
  };

  const addDepartment = async () => {
    const name = newDepartment.trim();
    if (!name || deptBusy) return;
    setDeptBusy(true);
    try {
      await apiFetch("/admin/departments", { method: "POST", body: JSON.stringify({ name }) });
      toast.success(`"${name}" added to platform departments.`);
      setNewDepartment("");
      await loadAdmin();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add department");
    } finally {
      setDeptBusy(false);
    }
  };

  const removeDepartment = async (id: string, name: string) => {
    try {
      await apiFetch(`/admin/departments/${id}`, { method: "DELETE" });
      toast.success(`"${name}" removed.`);
      await loadAdmin();
    } catch (err) {
      // Server rejects removal while doctors still belong to the category
      toast.error(err instanceof Error ? err.message : "Could not remove department");
    }
  };

  // No browser confirm() — a Sonner action toast plays its role instead
  const askRemoveDepartment = (id: string, name: string) => {
    toast.warning(`Remove "${name}"? It will disappear from all filters and forms.`, {
      action: {
        label: "Remove",
        onClick: () => {
          void removeDepartment(id, name);
        },
      },
    });
  };

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-10">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">Verify medical licenses, govern roles, monitor revenue, and audit payments.</p>
        </div>

        {/* Global Overview Analytics */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border p-5"><p className="text-xs text-muted-foreground">Platform Revenue</p><p className="text-2xl font-bold text-teal-600">৳{overview.totalRevenue}</p></div>
          <div className="rounded-2xl border p-5"><p className="text-xs text-muted-foreground">Total Users</p><p className="text-2xl font-bold">{overview.totalUsers}</p></div>
          <div className="rounded-2xl border p-5"><p className="text-xs text-muted-foreground">Active Appointments</p><p className="text-2xl font-bold">{overview.activeAppointments}</p></div>
        </section>

        {/* Top Specialties */}
        {overview.topSpecialties.length > 0 && (
          <section className="rounded-2xl border p-5 space-y-3">
            <h2 className="text-base font-semibold">Top Specialties</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {overview.topSpecialties.map((s) => (
                <div key={s.department} className="rounded-xl bg-muted/40 p-3">
                  <p className="font-medium text-sm">{s.department}</p>
                  <p className="text-xs text-muted-foreground">{s.bookings} bookings • ৳{s.revenue}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Doctor Verification & Management */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Doctor Verification & Management</h2>
          {doctors.map((doc) => {
            // Same fallback the status badge uses
            const status = doc.verificationStatus || (doc.isVerified ? "APPROVED" : "PENDING");
            const isApproved = status === "APPROVED";
            const isRejected = status === "REJECTED";
            const busy = reviewingId === doc._id;
            return (
              <div key={doc._id} className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{doc.name} • {doc.department}</p>
                    <StatusBadge value={status} />
                    {doc.isSuspended && <StatusBadge value="FAILED" />}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    License #{doc.licenseNumber} • {doc.clinicName}, {doc.city}
                    {doc.licenseDocumentUrl && (
                      <a href={doc.licenseDocumentUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-0.5 text-teal-600 underline">
                        Certificate <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isApproved || busy}
                    aria-pressed={isApproved}
                    onClick={() => reviewDoctor(doc._id, { verificationStatus: "APPROVED", isVerified: true })}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isApproved ? "✓ Approved" : "Approve"}
                  </button>
                  <button
                    type="button"
                    disabled={isRejected || busy}
                    aria-pressed={isRejected}
                    onClick={() => reviewDoctor(doc._id, { verificationStatus: "REJECTED", isVerified: false })}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRejected ? "✕ Rejected" : "Reject"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => reviewDoctor(doc._id, { isVerified: !doc.isVerified })}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Toggle Badge
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => reviewDoctor(doc._id, { isSuspended: !doc.isSuspended })}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {doc.isSuspended ? "Reactivate" : "Suspend"}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* User Roles */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">User Role Management</h2>
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Account</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b last:border-b-0">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3 text-muted-foreground">{u.email}</td>
                    <td className="p-3">
                      <select
                        value={u.role}
                        onChange={(e) => updateUser(u._id, { role: e.target.value as AdminUserRecord["role"] })}
                        className="rounded border px-2 py-1 text-xs bg-background"
                      >
                        <option value="USER">USER</option>
                        <option value="OPERATOR">OPERATOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => updateUser(u._id, { isSuspended: !u.isSuspended })}
                        className="rounded border px-2.5 py-1 text-xs"
                      >
                        {u.isSuspended ? "Reactivate" : "Suspend"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* All Bookings — platform-wide oversight */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">All Bookings</h2>
          {appointments.length === 0 ? (
            <p className="rounded-2xl border p-5 text-sm text-muted-foreground">No bookings yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Time</th>
                    <th className="p-3">Patient</th>
                    <th className="p-3">Specialist</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Mode</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id} className="border-b last:border-b-0">
                      <td className="p-3 whitespace-nowrap">{a.date}</td>
                      <td className="p-3 whitespace-nowrap text-muted-foreground">
                        {formatMinutes(a.startMinutes)}–{formatMinutes(a.endMinutes)}
                      </td>
                      <td className="p-3">{a.patientName || "Patient"}</td>
                      <td className="p-3">{a.doctorName || "Specialist"}</td>
                      <td className="p-3">{a.department || "—"}</td>
                      <td className="p-3 text-muted-foreground">{a.mode === "ONLINE" ? "Online" : "In-person"}</td>
                      <td className="p-3"><StatusBadge value={a.status} /></td>
                      <td className="p-3"><StatusBadge value={a.paymentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Transaction Audit */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Transaction Audit (Stripe)</h2>
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="p-3">Tran ID</th>
                  <th className="p-3">Gateway</th>
                  <th className="p-3">Patient</th>
                  <th className="p-3">Specialist</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id} className="border-b last:border-b-0">
                    <td className="p-3 font-mono text-xs">{tx.tranId}</td>
                    <td className="p-3">{tx.gateway}</td>
                    <td className="p-3">{tx.patientName || "Patient"}</td>
                    <td className="p-3">{tx.doctorName || "Specialist"}</td>
                    <td className="p-3 font-medium">৳{tx.amount}</td>
                    <td className="p-3"><StatusBadge value={tx.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Platform Categories — add/remove departments everywhere in the app */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Platform Departments</h2>
          <div className="flex flex-wrap gap-2">
            <input
              value={newDepartment}
              onChange={(e) => setNewDepartment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addDepartment();
                }
              }}
              maxLength={60}
              placeholder="New department name (e.g. Cardiology)"
              aria-label="New department name"
              className="rounded-lg border px-3 py-2 text-sm bg-background"
            />
            <button
              type="button"
              disabled={deptBusy || !newDepartment.trim()}
              onClick={() => void addDepartment()}
              className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {departments.map((d) => (
              <div
                key={d._id}
                className="flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm"
              >
                <span className="font-medium">{d.name}</span>
                <span className="text-xs text-muted-foreground">
                  {d.doctorCount} doctor{d.doctorCount === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  onClick={() => askRemoveDepartment(d._id, d.name)}
                  aria-label={`Remove ${d.name}`}
                  className="rounded p-0.5 text-rose-600 transition hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Departments appear in search filters, the homepage cards, and the specialist signup form. Removal is blocked while doctors still belong to the category.
          </p>
        </section>

        {/* Support Tickets */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Support Tickets</h2>
          {tickets.length === 0 ? (
            <p className="rounded-2xl border p-5 text-sm text-muted-foreground">No support tickets yet.</p>
          ) : (
            tickets.map((ticket) => (
              <div key={ticket._id} className="rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{ticket.subject}</p>
                    <StatusBadge value={ticket.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {ticket.name} • {ticket.email} • {new Date(ticket.createdAt).toLocaleString()}
                  </p>
                  <p className="text-sm">{ticket.message}</p>
                </div>
                <select
                  value={ticket.status}
                  onChange={(e) => updateTicketStatus(ticket._id, e.target.value as SupportTicket["status"])}
                  className="rounded border bg-background px-2 py-1 text-xs"
                  aria-label="Ticket status"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
              </div>
            ))
          )}
        </section>
      </div>
    </RoleGuard>
  );
}