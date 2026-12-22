"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bookmark, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { AuthGuard } from "@/components/auth/auth-guard";
import { DOCTOR_PLACEHOLDER } from "@/lib/placeholder";
import { useAuth } from "@/context/auth-context";
import type { Doctor } from "@/types/medinest";

// Fallback list shown until the live categories arrive (and if that request fails)
const FALLBACK_DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

// Price filter dropdown ranges (inclusive bounds, sent to the API as minFee/maxFee)
const FEE_RANGES: { min: string; max: string; label: string }[] = [
  { min: "", max: "", label: "Any Price" },
  { min: "", max: "1000", label: "Up to ৳1,000" },
  { min: "1000", max: "1500", label: "৳1,000 – ৳1,500" },
  { min: "1500", max: "2000", label: "৳1,500 – ৳2,000" },
  { min: "2000", max: "", label: "৳2,000 & above" },
];

function feeRangeLabel(min: string, max: string): string {
  if (min && max) return `৳${min} – ৳${max}`;
  if (min) return `৳${min} & above`;
  if (max) return `Up to ৳${max}`;
  return "Any Price";
}

// URL filters come from useSearchParams, which isn't available while prerendering,
// so the real page streams in behind a Suspense boundary that matches its layout.
export default function DoctorsPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<DoctorsPageFallback />}>
        <DoctorsCatalog />
      </Suspense>
    </AuthGuard>
  );
}

function DoctorsPageFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Find Medical Specialists</h1>
        <p className="text-sm text-muted-foreground mt-1">Filter verified doctors by department, location, fee, and rating.</p>
      </div>
      <div className="h-24 animate-pulse rounded-2xl border bg-muted/40" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl border bg-muted/40" />)}
      </div>
    </div>
  );
}

function DoctorsCatalog() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAuth();

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>(FALLBACK_DEPARTMENTS);

  const [q, setQ] = useState(params.get("q") ?? "");
  const [department, setDepartment] = useState(params.get("department") ?? "");
  const [city, setCity] = useState(params.get("city") ?? "");
  const [minFee, setMinFee] = useState(params.get("minFee") ?? "");
  const [maxFee, setMaxFee] = useState(params.get("maxFee") ?? "");
  const [sort, setSort] = useState(params.get("sort") ?? "rating");
  const page = Number(params.get("page") ?? "1") || 1;

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), limit: "9", sort });
      if (q) sp.set("q", q);
      if (department) sp.set("department", department);
      if (city) sp.set("city", city);
      if (minFee) sp.set("minFee", minFee);
      if (maxFee) sp.set("maxFee", maxFee);

      const res = await apiFetch<{ doctors: Doctor[]; totalPages: number }>(`/doctors?${sp.toString()}`);
      setDoctors(res.doctors ?? []);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load specialists");
    } finally {
      setLoading(false);
    }
  }, [page, sort, q, department, city, minFee, maxFee]);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors]);

  useEffect(() => {
    if (user?.role !== "USER") return;
    apiFetch<{ doctorIds: string[] }>("/doctors/wishlist")
      .then((res) => setWishlistIds(res.doctorIds ?? []))
      .catch(() => {});
  }, [user]);

  // Distinct cities for the city dropdown (dynamic from MongoDB)
  useEffect(() => {
    apiFetch<{ cities: string[] }>("/doctors/cities")
      .then((res) => setCities(res.cities ?? []))
      .catch(() => setCities([]));
  }, []);

  // Platform categories are managed by admins — keep the dropdown in sync
  useEffect(() => {
    apiFetch<{ departments: string[] }>("/departments")
      .then((res) => {
        if (Array.isArray(res.departments) && res.departments.length > 0) setDepartments(res.departments);
      })
      .catch(() => {}); // keep FALLBACK_DEPARTMENTS
  }, []);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams({ page: "1", sort });
    if (q.trim()) sp.set("q", q.trim());
    if (department) sp.set("department", department);
    if (city.trim()) sp.set("city", city.trim());
    if (minFee) sp.set("minFee", minFee);
    if (maxFee) sp.set("maxFee", maxFee);
    router.push(`/doctors?${sp.toString()}`);
  };

  // Pagination keeps the active search/filter params so page 2+ doesn't reset the list
  const goToPage = (next: number) => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (department) sp.set("department", department);
    if (city.trim()) sp.set("city", city.trim());
    if (minFee) sp.set("minFee", minFee);
    if (maxFee) sp.set("maxFee", maxFee);
    sp.set("sort", sort);
    sp.set("page", String(next));
    router.push(`/doctors?${sp.toString()}`);
  };

  const toggleWishlist = async (doctorId: string) => {
    if (user?.role !== "USER") {
      toast.error("Sign in as a patient to bookmark specialists");
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean }>(`/doctors/${doctorId}/wishlist`, { method: "POST" });
      setWishlistIds((prev) =>
        res.saved ? [...new Set([...prev, doctorId])] : prev.filter((id) => id !== doctorId)
      );
      toast.success(res.saved ? "Saved to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update wishlist");
    }
  };

  // Current fee selection as a dropdown key; unknown URL values (e.g. old bookmarks)
  // are preserved as a dynamically added option instead of being dropped
  const feeKey = `${minFee}-${maxFee}`;
  const knownFeeRange = FEE_RANGES.some((r) => `${r.min}-${r.max}` === feeKey);
  // Make sure a city from the URL always appears in the dropdown, even before/if the fetch returns
  const cityOptions = city && !cities.includes(city) ? [city, ...cities] : cities;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Find Medical Specialists</h1>
        <p className="text-sm text-muted-foreground mt-1">Filter verified doctors by department, location, fee, and rating.</p>
      </div>

      <form onSubmit={applyFilters} className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input placeholder="Search name / specialty" value={q} onChange={(e) => setQ(e.target.value)} className="rounded-lg border px-3 py-2 text-sm lg:col-span-2" />
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-lg border px-3 py-2 text-sm bg-background">
          {["", ...departments].map((d) => <option key={d || "all"} value={d}>{d || "All Departments"}</option>)}
        </select>
        <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-lg border px-3 py-2 text-sm bg-background" aria-label="City">
          <option value="">All Cities</option>
          {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={feeKey}
          onChange={(e) => {
            const [min = "", max = ""] = e.target.value.split("-");
            setMinFee(min);
            setMaxFee(max);
          }}
          className="rounded-lg border px-3 py-2 text-sm bg-background"
          aria-label="Price range"
        >
          {FEE_RANGES.map((r) => (
            <option key={`${r.min}-${r.max}`} value={`${r.min}-${r.max}`}>{r.label}</option>
          ))}
          {!knownFeeRange && <option value={feeKey}>{feeRangeLabel(minFee, maxFee)}</option>}
        </select>
        <div className="flex gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="w-full rounded-lg border px-2 py-2 text-sm bg-background">
            <option value="rating">Top Rated</option>
            <option value="fee_asc">Fee: Low → High</option>
            <option value="fee_desc">Fee: High → Low</option>
          </select>
          <button type="submit" className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white">Filter</button>
        </div>
      </form>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl border bg-muted/40" />)}
        </div>
      ) : doctors.length === 0 ? (
        <div className="rounded-2xl border p-12 text-center text-sm text-muted-foreground">No specialists match your filters.</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doc) => {
            const isSaved = wishlistIds.includes(doc._id);
            // Real patient feedback when present, seeded catalog values otherwise
            const hasRealRatings = (doc.ratingCount ?? 0) > 0;
            const displayRating = (hasRealRatings ? (doc.avgRating ?? 0) : doc.rating).toFixed(1);
            const displayCount = hasRealRatings ? (doc.ratingCount ?? 0) : doc.reviewCount;
            return (
              <div key={doc._id} className="rounded-2xl border p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={doc.avatarUrl || DOCTOR_PLACEHOLDER} alt={doc.name} className="h-14 w-14 rounded-xl object-cover bg-muted" />
                    <div>
                      <h2 className="font-semibold flex items-center gap-1">
                        {doc.name} {doc.isVerified && <ShieldCheck className="h-4 w-4 text-teal-600" />}
                      </h2>
                      <p className="text-xs text-muted-foreground">{doc.department} • {doc.city}</p>
                      <p className="text-xs text-muted-foreground">{doc.clinicName} • {doc.experienceYears} yrs</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => toggleWishlist(doc._id)} aria-label="Bookmark specialist" className="rounded-lg border p-2 hover:bg-muted">
                    <Bookmark className={`h-4 w-4 ${isSaved ? "fill-teal-600 text-teal-600" : ""}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t text-sm">
                  <span className="font-semibold">৳{doc.fee}</span>
                  <span className="flex items-center gap-1 text-amber-500">
                    <Star className="h-4 w-4 fill-current" /> {displayRating} ({displayCount})
                  </span>
                  <Link href={`/doctors/${doc._id}`} className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-700">
                    View Slots
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        <button
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
          className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
        <button
          disabled={page >= totalPages}
          onClick={() => goToPage(page + 1)}
          className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}