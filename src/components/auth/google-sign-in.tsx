"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth, type AuthUser } from "@/context/auth-context";
import { postAuthTarget } from "@/lib/auth-redirect";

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

interface GoogleSignInButtonProps {
  // Role requested for NEW accounts (registration only). Existing accounts keep their stored role.
  role?: "USER" | "OPERATOR";
}

export function GoogleSignInButton({ role }: GoogleSignInButtonProps) {
  const router = useRouter();
  const { setUser } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  // Guards against React StrictMode double-mounting rendering the button twice
  const initializedRef = useRef(false);
  // The GIS button is initialized once, so read the latest role through a ref
  const roleRef = useRef(role);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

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
          body: JSON.stringify({
            credential: response.credential,
            ...(roleRef.current ? { role: roleRef.current } : {}),
          }),
        });
        setUser(res.user);
        toast.success(`Welcome, ${res.user.name}`);
        // Honors ?next= from the login wall, else the role dashboard
        router.push(postAuthTarget(res.user.role));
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
        // size must be "medium" (or "small") to suppress Google's personalized
        // "Continue as <name>" variant — with "large" GIS swaps the configured
        // text for the signed-in account's name/email/picture.
        // https://developers.google.com/identity/gsi/web/guides/personalized-button
        size: "medium",
        width: 400,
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

  // Google renders its own button in-page (a div[role="button"] styled by a stylesheet it
  // injects into the document). It is restyled to match the auth form inputs by the
  // `.gsi-signin` rules in globals.css.
  return <div ref={containerRef} className="gsi-signin w-full" />;
}
