"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";

/**
 * Keeps signed-out visitors out of the app. Every route except the homepage,
 * /login and /register renders through this guard: while the session check runs
 * we show a placeholder, and when it comes back empty the visitor is sent to
 * /login with a `next` param so they land back where they were headed.
 *
 * The session lives in an HTTP-only cookie on the API's origin, so this check
 * must happen client-side (the Next.js middleware cannot read that cookie).
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const next = window.location.pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [user, loading, router]);

  // Covers both "still checking" and "checked — signed out, redirecting"
  if (loading || !user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
        Verifying session...
      </div>
    );
  }

  return <>{children}</>;
}
