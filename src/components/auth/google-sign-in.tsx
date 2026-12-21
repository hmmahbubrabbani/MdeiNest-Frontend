"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth, type AuthUser } from "@/context/auth-context";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton() {
  const router = useRouter();
  const { setUser } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  // Guards against React StrictMode double-mounting rendering the button twice
  const initializedRef = useRef(false);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const handleCredential = async (response: { credential?: string }) => {
      if (!response.credential) {
        toast.error("Google sign in was cancelled or blocked");
        return;
      }
      try {
        const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/google", {
          method: "POST",
          body: JSON.stringify({ credential: response.credential }),
        });
        setUser(res.user);
        toast.success(`Welcome, ${res.user.name}`);
        const target =
          res.user.role === "ADMIN"
            ? "/dashboard/admin"
            : res.user.role === "OPERATOR"
            ? "/dashboard/operator"
            : "/dashboard/patient";
        router.push(target);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Google sign in failed");
      }
    };

    const init = () => {
      if (!window.google || !containerRef.current || initializedRef.current) return;
      initializedRef.current = true;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredential,
      });
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: 360,
        text: "continue_with",
      });
    };

    if (window.google) {
      init();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = init;
    script.onerror = () => {
      toast.error("Could not load Google Sign-In. Check your network or ad blocker.");
    };
    document.head.appendChild(script);

    return () => {
      script.onload = null;
      script.onerror = null;
    };
  }, [setUser, router]);

  if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) return null;

  return <div ref={containerRef} className="mt-3 flex justify-center" />;
}
