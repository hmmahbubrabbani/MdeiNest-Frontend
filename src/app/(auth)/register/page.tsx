"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth, type AuthUser } from "@/context/auth-context";
import { PasswordInput } from "@/components/auth/password-input";
import { GoogleSignInButton } from "@/components/auth/google-sign-in";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

export default function RegisterPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "USER" as "USER" | "OPERATOR",
    avatarUrl: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PASSWORD_REGEX.test(form.password)) {
      toast.error("Password must be 6+ chars with at least 1 uppercase and 1 lowercase letter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setUser(res.user);
      toast.success("Account created! Welcome to MediNest.");
      router.push(res.user.role === "OPERATOR" ? "/dashboard/operator" : "/dashboard/patient");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-bold">Create your MediNest account</h1>
      <p className="text-sm text-muted-foreground mt-1">Register as a Patient or Doctor/Clinic Operator.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <input
          required
          placeholder="Full Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <input
          required
          type="email"
          placeholder="Email Address"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <PasswordInput
          required
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
          placeholder="Password (6+ chars, A-Z & a-z)"
          autoComplete="new-password"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as "USER" | "OPERATOR" })}
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm bg-background"
        >
          <option value="USER">Patient (Book Appointments)</option>
          <option value="OPERATOR">Doctor / Clinic Operator</option>
        </select>
        <input
          type="url"
          placeholder="Profile Image URL (optional)"
          value={form.avatarUrl}
          onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <button
          disabled={submitting}
          className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "Creating Account..." : "Register"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">OR</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <GoogleSignInButton role={form.role} />

      <p className="mt-4 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-teal-600 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}