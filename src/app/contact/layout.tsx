import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";

// /contact requires a signed-in session
export default function ContactLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
