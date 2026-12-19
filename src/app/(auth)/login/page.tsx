"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth, type AuthUser } from "@/context/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      toast.success(`Welcome back, ${res.user.name}`);
      const target =
        res.user.role === "ADMIN"
          ? "/dashboard/admin"
          : res.user.role === "OPERATOR"
          ? "/dashboard/operator"
          : "/dashboard/patient";
      router.push(target);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    const base = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1").replace(/\/api\/v1$/, "");
    window.location.href = `${base}/api/v1/auth/google`;
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-bold">Sign in to MediNest</h1>
      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <input
          required
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <input
          required
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <button
          disabled={submitting}
          className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Login"}
        </button>
      </form>

      <button
        type="button"
        onClick={handleGoogleLogin}
        className="mt-3 w-full rounded-lg border py-2.5 text-sm font-medium hover:bg-muted"
      >
        Continue with Google
      </button>

      <p className="mt-4 text-sm text-muted-foreground">
        New here? <Link href="/register" className="text-teal-600 underline">Create an account</Link>
      </p>
    </div>
  );
}