import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";

// /about requires a signed-in session
export default function AboutLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
