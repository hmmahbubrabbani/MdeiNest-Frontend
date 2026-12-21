"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bookmark, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import type { Doctor } from "@/types/medinest";

const DEPARTMENTS = [
  "",
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

export default function DoctorsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAuth();

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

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
    if (!user) {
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Find Medical Specialists</h1>
        <p className="text-sm text-muted-foreground mt-1">Filter verified doctors by department, location, fee, and rating.</p>
      </div>

      <form onSubmit={applyFilters} className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 lg:grid-cols-7">
        <input placeholder="Search name / specialty" value={q} onChange={(e) => setQ(e.target.value)} className="rounded-lg border px-3 py-2 text-sm lg:col-span-2" />
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-lg border px-3 py-2 text-sm bg-background">
          {DEPARTMENTS.map((d) => <option key={d || "all"} value={d}>{d || "All Departments"}</option>)}
        </select>
        <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
        <input type="number" placeholder="Min ৳" value={minFee} onChange={(e) => setMinFee(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
        <input type="number" placeholder="Max ৳" value={maxFee} onChange={(e) => setMaxFee(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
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
            return (
              <div key={doc._id} className="rounded-2xl border p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={doc.avatarUrl || "https://i.ibb.co/placeholder-doctor.png"} alt={doc.name} className="h-14 w-14 rounded-xl object-cover bg-muted" />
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
                    <Star className="h-4 w-4 fill-current" /> {doc.rating.toFixed(1)} ({doc.reviewCount})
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