import type { UserRole } from "@/context/auth-context";

/**
 * The path a guest was heading to before hitting the login wall.
 * Only same-origin paths qualify: a single leading slash, never "//other-host",
 * and never the auth pages themselves (avoids a login loop).
 */
export function readSafeNext(): string | null {
  if (typeof window === "undefined") return null;
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  if (next.startsWith("/login") || next.startsWith("/register")) return null;
  return next;
}

/**
 * Where to send a user right after signing in: the page they originally asked
 * for when it is safe, otherwise their role's dashboard.
 */
export function postAuthTarget(role: UserRole): string {
  return (
    readSafeNext() ??
    (role === "ADMIN"
      ? "/dashboard/admin"
      : role === "OPERATOR"
        ? "/dashboard/operator"
        : "/dashboard/patient")
  );
}
