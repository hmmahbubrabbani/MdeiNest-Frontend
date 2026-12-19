"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, ShieldCheck, Star, Stethoscope } from "lucide-react";
import { apiFetch } from "@/lib/api";

const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

const STEPS = [
  { step: "01", title: "Find Doctor", desc: "Filter verified specialists by department, city, or fee." },
  { step: "02", title: "Pick Slot", desc: "Select an open online or in-person consultation window." },
  { step: "03", title: "Instant Payment", desc: "Confirm securely via SSLCommerz or Stripe sandbox." },
  { step: "04", title: "Get Consultation", desc: "Join your visit, receive notes, and access prescriptions." },
];

const TESTIMONIALS = [
  { name: "Nadia Rahman", quote: "Booked a cardiologist in under two minutes with transparent fees.", rating: "5.0" },
  { name: "Tanvir Ahmed", quote: "Digital prescriptions and clear slot timings saved me a full afternoon.", rating: "4.9" },
  { name: "Farhana Islam", quote: "AI triage pointed me straight to dermatology without guesswork.", rating: "5.0" },
];

interface DoctorItem {
  _id: string;
  name: string;
  department: string;
  city: string;
  fee: number;
  rating?: number;
  avatarUrl?: string;
}

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    apiFetch<{ doctors: DoctorItem[] }>("/doctors?limit=6&sort=rating")
      .then((res) => setDoctors(res.doctors ?? []))
      .catch(() => setDoctors([]));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city.trim()) params.set("city", city.trim());
    router.push(`/doctors?${params.toString()}`);
  };

  return (
    <div className="space-y-20 pb-16">
      {/* Hero */}
      <section className="bg-gradient-to-b from-teal-500/10 to-transparent py-16 px-4">
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl sm:text-5xl font-bold tracking-tight"
          >
            Verified specialists, guaranteed slots, smarter triage.
          </motion.h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Connect with licensed clinics and medical specialists for online or in-person consultations.
          </p>

          <form onSubmit={handleSearch} className="mx-auto max-w-2xl grid sm:grid-cols-3 gap-2 rounded-2xl border bg-background p-2 shadow-sm">
            <div className="flex items-center gap-2 px-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                placeholder="Specialty or doctor"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
            <input
              placeholder="City (e.g., Dhaka)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border sm:border-0 sm:border-l px-3 py-2 text-sm outline-none"
            />
            <button type="submit" className="rounded-xl bg-teal-600 py-2.5 text-sm font-medium text-white hover:bg-teal-700">
              Search Care
            </button>
          </form>
        </div>
      </section>

      {/* Featured Specialists */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Featured Medical Specialists</h2>
          <Link href="/doctors" className="text-sm font-medium text-teal-600 hover:underline">View all</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doc) => (
            <div key={doc._id} className="rounded-2xl border p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={doc.avatarUrl || "https://i.ibb.co/placeholder-doctor.png"}
                  alt={doc.name}
                  className="h-14 w-14 rounded-xl object-cover bg-muted"
                />
                <div>
                  <h3 className="font-semibold flex items-center gap-1">
                    {doc.name} <ShieldCheck className="h-4 w-4 text-teal-600" />
                  </h3>
                  <p className="text-xs text-muted-foreground">{doc.department} • {doc.city}</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">৳{doc.fee}</span>
                <span className="flex items-center gap-1 text-amber-500">
                  <Star className="h-4 w-4 fill-current" /> {(doc.rating ?? 4.9).toFixed(1)}
                </span>
                <Link href={`/doctors/${doc._id}`} className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white">
                  Book Slot
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Departments */}
      <section id="departments" className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <h2 className="text-2xl font-bold">Browse by Department</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((dept) => (
            <Link
              key={dept}
              href={`/doctors?department=${encodeURIComponent(dept)}`}
              className="group rounded-2xl border p-5 hover:border-teal-600 transition-colors flex items-center justify-between"
            >
              <span className="font-medium flex items-center gap-2.5">
                <Stethoscope className="h-5 w-5 text-teal-600" /> {dept}
              </span>
              <span className="text-xs text-muted-foreground group-hover:text-teal-600">Explore →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <h2 className="text-2xl font-bold">How MediNest Works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.step} className="rounded-2xl border p-5 space-y-2">
              <span className="text-xs font-bold text-teal-600">STEP {s.step}</span>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Metrics & Testimonial Slider */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="grid gap-4 sm:grid-cols-3 rounded-2xl border bg-muted/40 p-6 text-center">
          <div><p className="text-3xl font-bold text-teal-600">10,000+</p><p className="text-sm text-muted-foreground">Consultations Completed</p></div>
          <div><p className="text-3xl font-bold text-teal-600">98.4%</p><p className="text-sm text-muted-foreground">Patient Satisfaction</p></div>
          <div><p className="text-3xl font-bold text-teal-600">350+</p><p className="text-sm text-muted-foreground">Verified Specialists</p></div>
        </div>

        <div className="rounded-2xl border p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-base italic">“{TESTIMONIALS[slide].quote}”</p>
            <p className="text-sm font-semibold mt-2">
              {TESTIMONIALS[slide].name} • ★ {TESTIMONIALS[slide].rating}
            </p>
          </div>
          <div className="flex gap-2">
            {TESTIMONIALS.map((t, i) => (
              <button
                key={t.name}
                type="button"
                onClick={() => setSlide(i)}
                className={`h-2.5 rounded-full transition-all ${slide === i ? "w-8 bg-teal-600" : "w-2.5 bg-muted-foreground/30"}`}
                aria-label={`Testimonial ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
