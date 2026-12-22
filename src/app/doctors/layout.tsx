import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";

// /doctors and /doctors/[id] require a signed-in session
export default function DoctorsLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
