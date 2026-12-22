import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";

// /payment/[status] requires a signed-in session (the paying user's own cookie
// survives the round-trip to Stripe and back)
export default function PaymentLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
