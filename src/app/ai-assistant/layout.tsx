import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";

// /ai-assistant requires a signed-in session
export default function AiAssistantLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
