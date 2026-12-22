import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";

// /profile requires a signed-in session
export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
