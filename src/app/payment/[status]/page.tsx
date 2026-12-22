"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { AuthGuard } from "@/components/auth/auth-guard";

// useParams/useSearchParams aren't available while prerendering, so the status
// result streams in behind Suspense; this is both its fallback and its pending state.
export default function PaymentStatusPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<VerifyingPayment />}>
        <PaymentStatusContent />
      </Suspense>
    </AuthGuard>
  );
}

function VerifyingPayment() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
      <Loader2 className="mx-auto h-14 w-14 text-teal-600 animate-spin" />
      <h1 className="text-2xl font-bold">Verifying Payment...</h1>
      <p className="text-sm text-muted-foreground">Please wait while we confirm your transaction.</p>
    </div>
  );
}

function PaymentStatusContent() {
  const { status } = useParams<{ status: string }>();
  const sp = useSearchParams();
  const tranId = sp.get("tran_id");
  const sessionId = sp.get("session_id");

  const [verifying, setVerifying] = useState(status === "success" && !!sessionId);
  const [verified, setVerified] = useState(false);

  const isSuccess = status === "success" && verified;
  const isCancel = status === "cancel";
  const isPending = status === "success" && !verified && !verifying;

  useEffect(() => {
    if (status === "success" && sessionId) {
      apiFetch<{ success: boolean; status: string; tranId: string }>(
        `/payments/stripe/verify?session_id=${encodeURIComponent(sessionId)}${tranId ? `&tran_id=${encodeURIComponent(tranId)}` : ""}`
      )
        .then((res) => {
          setVerified(res.status === "paid");
        })
        .catch(() => {
          setVerified(false);
        })
        .finally(() => {
          setVerifying(false);
        });
    }
  }, [status, sessionId, tranId]);

  if (verifying) return <VerifyingPayment />;

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
      {isSuccess ? (
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
      ) : isCancel ? (
        <AlertCircle className="mx-auto h-14 w-14 text-amber-500" />
      ) : (
        <XCircle className="mx-auto h-14 w-14 text-red-600" />
      )}
      <h1 className="text-2xl font-bold">
        {isSuccess
          ? "Payment Verified & Slot Confirmed"
          : isCancel
          ? "Payment Cancelled"
          : "Payment Failed"}
      </h1>
      {tranId && <p className="text-xs text-muted-foreground">Transaction ID: {tranId}</p>}
      {isSuccess && (
        <p className="text-sm text-emerald-600">
          Your appointment has been confirmed. Check your dashboard for details.
        </p>
      )}
      <div className="pt-4 flex justify-center gap-3">
        <Link
          href="/dashboard/patient"
          className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white"
        >
          Go to My Appointments
        </Link>
        <Link href="/doctors" className="rounded-xl border px-5 py-2.5 text-sm font-medium">
          Browse Doctors
        </Link>
      </div>
    </div>
  );
}
