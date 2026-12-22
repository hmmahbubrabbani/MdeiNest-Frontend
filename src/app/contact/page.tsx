"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { AuthGuard } from "@/components/auth/auth-guard";

export default function ContactPage() {
  return (
    <AuthGuard>
      <ContactContent />
    </AuthGuard>
  );
}

function ContactContent() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiFetch("/support/tickets", { method: "POST", body: JSON.stringify(form) });
      toast.success("Support ticket submitted. Our team will respond shortly.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit ticket");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 grid gap-8 lg:grid-cols-2">
      <form onSubmit={handleSubmit} className="rounded-2xl border p-6 space-y-4">
        <h1 className="text-2xl font-bold">Contact & Support</h1>
        <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border px-3.5 py-2.5 text-sm" />
        <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border px-3.5 py-2.5 text-sm" />
        <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full rounded-lg border px-3.5 py-2.5 text-sm" />
        <textarea required rows={4} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-lg border p-3.5 text-sm" />
        <button disabled={sending} className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white">
          {sending ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>

      <div className="space-y-4">
        <div className="rounded-2xl border p-6 space-y-2 text-sm">
          <h2 className="font-semibold text-base">Hotlines & Emergency</h2>
          <p>Patient Support: +880-1700-000111</p>
          <p>Emergency Helpline: 999 (Immediate ambulance dispatch)</p>
        </div>
        <iframe
          title="MediNest Clinic Hub Map"
          src="https://www.openstreetmap.org/export/embed.html?bbox=90.35%2C23.72%2C90.45%2C23.82&layer=mapnik"
          className="h-72 w-full rounded-2xl border"
        />
      </div>
    </div>
  );
}