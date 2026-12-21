"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";

// Export the types we need
export type UserRole = "USER" | "OPERATOR" | "ADMIN";

export interface AuthUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  bio?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, role?: UserRole) => Promise<void>;
  googleSignIn: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/me");
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Ignore logout errors
    }
    setUser(null);
    toast.success("Signed out of MediNest");
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      toast.success(`Welcome back, ${res.user.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
      throw err;
    }
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string, role: UserRole = "USER") => {
    try {
      const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, role }),
      });
      setUser(res.user);
      toast.success("Account created! Welcome to MediNest.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
      throw err;
    }
  }, []);

  const googleSignIn = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; user: AuthUser }>("/auth/google", {
        method: "POST",
      });
      setUser(res.user);
      toast.success(`Welcome, ${res.user.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign in failed");
      throw err;
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, setUser, logout, signIn, signUp, googleSignIn }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}