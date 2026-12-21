"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, type UserRole } from "@/context/auth-context";

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      const fallback =
        user.role === "ADMIN"
          ? "/dashboard/admin"
          : user.role === "OPERATOR"
          ? "/dashboard/operator"
          : "/dashboard/patient";
      router.replace(fallback);
    }
  }, [user, loading, allowedRoles, router]);

  if (loading || !user || !allowedRoles.includes(user.role)) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">Verifying session...</div>;
  }

  return <>{children}</>;
}