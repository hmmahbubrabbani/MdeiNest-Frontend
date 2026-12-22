"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth, type AuthUser } from "@/context/auth-context";
import { postAuthTarget } from "@/lib/auth-redirect";
import { GoogleSignInButton } from "@/components/auth/google-sign-in";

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
      // Sends the visitor back to the page the login wall interrupted, else their dashboard
      router.push(postAuthTarget(res.user.role));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-bold">Sign in to MediNest</h1>
      {/* autoComplete="off" keeps the browser from pre-filling a previously saved login */}
      <form onSubmit={handleLogin} className="mt-6 space-y-4" autoComplete="off">
        <input
          required
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="off"
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <input
          required
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          className="w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <button
          disabled={submitting}
          className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Login"}
        </button>
      </form>

      <div className="mt-3">
        <GoogleSignInButton />
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        New here? <Link href="/register" className="text-teal-600 underline">Create an account</Link>
      </p>
    </div>
  );
}