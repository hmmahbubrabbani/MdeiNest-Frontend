"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AVATAR_PLACEHOLDER } from "@/lib/placeholder";
import {
  ChevronDown,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  CalendarCheck,
  UserCog,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth, type UserRole } from "@/context/auth-context";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/doctors" },
  { label: "Clinics & Departments", href: "/#departments" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "AI Health Assistant", href: "/ai-assistant" },
];

function getDashboardRoute(role: UserRole) {
  if (role === "ADMIN") return "/dashboard/admin";
  if (role === "OPERATOR") return "/dashboard/operator";
  return "/dashboard/patient";
}

function getQueueRoute(role: UserRole) {
  if (role === "OPERATOR") return "/dashboard/operator#queue";
  return "/dashboard/patient#appointments";
}

function NavLinkShell({ href, label, active = false }: { href: string; label: string; active?: boolean }) {
  return (
    <Link
      href={href}
      className={`transition-colors hover:text-teal-600 ${active ? "text-teal-600" : "text-muted-foreground"}`}
    >
      {label}
    </Link>
  );
}

// Reads the URL to highlight the current link. usePathname isn't available while
// prerendering, so it's suspended with an identical inactive link as the fallback.
function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  return <NavLinkShell href={href} label={label} active={pathname === href} />;
}

export function Navbar() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = saved ? saved === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", dark);
    setIsDark(dark);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span>
            Medi<span className="text-teal-600">Nest</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {NAV_LINKS.map((item) => (
            <Suspense key={item.href} fallback={<NavLinkShell href={item.href} label={item.label} />}>
              <NavLink href={item.href} label={item.label} />
            </Suspense>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-muted"
          >
            {mounted ? (
              isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
          ) : !user ? (
            <>
              <Link href="/login" className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted">
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                Register
              </Link>
            </>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full border px-3 py-1.5 text-sm hover:bg-muted"
              >
                <img
                  src={user.avatarUrl || AVATAR_PLACEHOLDER}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover bg-teal-100"
                />
                <span className="font-medium max-w-28 truncate">{user.name}</span>
                <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                  {user.role === "OPERATOR" ? "Doctor" : user.role === "ADMIN" ? "Admin" : "Patient"}
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border bg-popover p-1.5 shadow-lg">
                  <Link
                    href={getDashboardRoute(user.role)}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                  >
                    <LayoutDashboard className="h-4 w-4" /> Dashboard
                  </Link>
                  <Link
                    href={getQueueRoute(user.role)}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    {user.role === "OPERATOR" ? "Schedule Queue" : "My Appointments"}
                  </Link>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                  >
                    <UserCog className="h-4 w-4" /> Profile Settings
                  </Link>
                  <div className="my-1 border-t" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-muted"
          >
            {mounted ? (
              isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <button type="button" onClick={() => setMobileOpen((o) => !o)} className="p-2">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t bg-background px-4 py-4 space-y-3 md:hidden">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-1 text-sm font-medium"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t flex gap-2">
            {!user ? (
              <>
                <Link href="/login" className="flex-1 rounded-lg border py-2 text-center text-sm">
                  Login
                </Link>
                <Link href="/register" className="flex-1 rounded-lg bg-teal-600 py-2 text-center text-sm text-white">
                  Register
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-lg bg-red-600 py-2 text-sm text-white"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}