"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Baby,
  Brain,
  Bone,
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  Sparkles,
  Star,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { DOCTOR_PLACEHOLDER } from "@/lib/placeholder";
import { displayDoctorRating } from "@/types/medinest";

// Known categories with their icon + subtitle. The live list from the server decides
// which cards render; a name an admin added falls back to a generic card. Every card
// deep-links to /doctors?department=<name>.
const DEPARTMENTS: { name: string; subtitle: string; icon: LucideIcon }[] = [
  { name: "Cardiology", subtitle: "Heart & Vascular Care", icon: Heart },
  { name: "Neurology", subtitle: "Brain, Spine & Nerves", icon: Brain },
  { name: "Pediatrics", subtitle: "Child Health Care", icon: Baby },
  { name: "Dermatology", subtitle: "Skin, Hair & Allergy Care", icon: Sparkles },
  { name: "Orthopedics", subtitle: "Bone, Muscle & Joint Care", icon: Bone },
  { name: "General Medicine", subtitle: "Primary Care Physician", icon: Stethoscope },
];

const STEPS = [
  { step: "01", title: "Find Doctor", desc: "Filter verified specialists by department, city, or fee." },
  { step: "02", title: "Pick Slot", desc: "Select an open online or in-person consultation window." },
  { step: "03", title: "Instant Payment", desc: "Confirm securely via Stripe checkout." },
  { step: "04", title: "Get Consultation", desc: "Join your visit, receive notes, and access prescriptions." },
];

const TESTIMONIALS = [
  { name: "Nadia Rahman", quote: "Booked a cardiologist in under two minutes with transparent fees.", rating: "5.0" },
  { name: "Tanvir Ahmed", quote: "Digital prescriptions and clear slot timings saved me a full afternoon.", rating: "4.9" },
  { name: "Farhana Islam", quote: "AI triage pointed me straight to dermatology without guesswork.", rating: "5.0" },
];

// Hero banner: full-cover background photos that play one after another
const HERO_SLIDES = [
  {
    image: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=1920&q=80",
    title: "Verified specialists, guaranteed slots, smarter triage.",
    subtitle: "Connect with licensed clinics and medical specialists for online or in-person consultations.",
  },
  {
    image: "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=1920&q=80",
    title: "Consult a trusted specialist without the waiting room.",
    subtitle: "Search by specialty or city and book an online or in-person visit in minutes.",
  },
  {
    image: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=1920&q=80",
    title: "Wards, slots and clinics — all in one place.",
    subtitle: "Live availability across departments so you always get a guaranteed slot.",
  },
];

interface DoctorItem {
  _id: string;
  name: string;
  department: string;
  city: string;
  fee: number;
  rating?: number;
  reviewCount?: number;
  avgRating?: number;
  ratingCount?: number;
  experienceYears?: number;
  isVerified?: boolean;
  avatarUrl?: string;
}

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [slide, setSlide] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [testimonialPaused, setTestimonialPaused] = useState(false);
  // null until the live category list arrives — then it drives the department cards
  const [activeDepartments, setActiveDepartments] = useState<string[] | null>(null);

  useEffect(() => {
    apiFetch<{ doctors: DoctorItem[] }>("/doctors?limit=6&sort=rating")
      .then((res) => setDoctors(res.doctors ?? []))
      .catch(() => setDoctors([]));
  }, []);

  // Platform categories are managed by admins — keep the homepage cards in sync
  useEffect(() => {
    apiFetch<{ departments: string[] }>("/departments")
      .then((res) => {
        if (Array.isArray(res.departments) && res.departments.length > 0) setActiveDepartments(res.departments);
      })
      .catch(() => {}); // keep the default catalog
  }, []);

  // Auto-advance the hero banner one image after another (pauses on hover)
  useEffect(() => {
    if (heroPaused) return;
    const timer = setTimeout(() => setHeroIndex((i) => (i + 1) % HERO_SLIDES.length), 6000);
    return () => clearTimeout(timer);
  }, [heroIndex, heroPaused]);

  // Auto-rotate testimonials (pauses on hover; skipped for reduced-motion users)
  useEffect(() => {
    if (testimonialPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setSlide((s) => (s + 1) % TESTIMONIALS.length), 5000);
    return () => clearInterval(timer);
  }, [slide, testimonialPaused]);

  const goToHero = (index: number) => {
    setHeroIndex((index + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  // Which department cards to show: server order when available, default catalog
  // otherwise; admin-added names get a generic icon/subtitle.
  const shownDepartments = useMemo(() => {
    const names = activeDepartments ?? DEPARTMENTS.map((d) => d.name);
    return names.map(
      (name) =>
        DEPARTMENTS.find((d) => d.name === name) ?? {
          name,
          subtitle: "Specialist Consultation",
          icon: Stethoscope,
        }
    );
  }, [activeDepartments]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city.trim()) params.set("city", city.trim());
    router.push(`/doctors?${params.toString()}`);
  };

  return (
    <div className="space-y-20 pb-16">
      {/* Hero: full-cover background photos playing one after another */}
      <section className="px-4 pt-8">
        <div
          className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border bg-background"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
        >
          {/* Background images — only the active one is visible */}
          <div className="absolute inset-0" aria-hidden="true">
            {HERO_SLIDES.map((item, i) => (
              <Image
                key={item.image}
                src={item.image}
                alt=""
                fill
                priority={i === 0}
                sizes="(max-width: 1280px) 100vw, 1280px"
                className={`hero-slide-img object-cover transition-opacity duration-700 ${
                  i === heroIndex ? "is-active opacity-100" : "opacity-0"
                }`}
              />
            ))}
          </div>

          {/* Scrim: a light tint everywhere + a soft glow behind the centered copy, so the
              photo stays clearly visible at the edges while the text keeps its contrast */}
          <div className="absolute inset-0 bg-background/20" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_90%_at_center,color-mix(in_oklab,var(--background)_75%,transparent),transparent)]" />

          {/* Copy + specialist search */}
          <div className="relative z-10 mx-auto flex min-h-[420px] max-w-3xl flex-col items-center justify-center gap-7 px-6 py-14 text-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={heroIndex}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="space-y-4"
              >
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
                  {HERO_SLIDES[heroIndex].title}
                </h1>
                <p className="mx-auto max-w-2xl text-muted-foreground">
                  {HERO_SLIDES[heroIndex].subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            <form onSubmit={handleSearch} className="grid w-full max-w-2xl gap-2 rounded-2xl border bg-background/95 p-2 shadow-sm sm:grid-cols-3">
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

          {/* Previous / next */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => goToHero(heroIndex - 1)}
            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border bg-background/85 p-2 text-muted-foreground shadow-sm transition-colors hover:bg-background"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => goToHero(heroIndex + 1)}
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border bg-background/85 p-2 text-muted-foreground shadow-sm transition-colors hover:bg-background"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Slide indicators */}
          <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {HERO_SLIDES.map((item, i) => (
              <button
                key={item.image}
                type="button"
                onClick={() => goToHero(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === heroIndex}
                className={`h-2.5 rounded-full transition-all ${
                  i === heroIndex ? "w-8 bg-teal-600" : "w-2.5 bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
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
            <div
              key={doc._id}
              className="group overflow-hidden rounded-2xl border bg-background transition-all hover:border-teal-600 hover:shadow-md"
            >
              <div className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-3 p-4">
                {/* Photo + availability dot */}
                <div className="relative h-28">
                  <img
                    src={doc.avatarUrl || DOCTOR_PLACEHOLDER}
                    alt={doc.name}
                    className="h-28 w-24 rounded-xl object-cover bg-muted"
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background ${
                      doc.isVerified ? "bg-green-500" : "bg-muted-foreground/40"
                    }`}
                  />
                </div>

                {/* Name, rating, specialty ribbon */}
                <div className="min-w-0 space-y-1.5 pt-0.5">
                  <h3 className="font-semibold leading-snug">{doc.name}</h3>
                  <p className="flex items-center gap-1.5 text-sm">
                    <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                    <span className="font-medium">{(displayDoctorRating(doc).avg ?? 4.9).toFixed(1)}</span>
                    <span className="text-muted-foreground">({displayDoctorRating(doc).count})</span>
                  </p>
                  <span className="inline-block bg-teal-600 py-1 pl-3 pr-4 text-xs font-medium text-white [clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_50%,calc(100%_-_10px)_100%,0_100%)]">
                    {doc.department}
                  </span>
                </div>

                {/* Experience under the photo */}
                <div className="text-center">
                  <p className="text-sm font-bold leading-tight">{doc.experienceYears ?? 0}+Years</p>
                  <p className="text-xs text-muted-foreground">Experience</p>
                </div>

                {/* Fee + detail link */}
                <div className="flex items-center justify-between border-t pt-2.5">
                  <span className="text-lg font-bold">৳{doc.fee}</span>
                  <Link
                    href={`/doctors/${doc._id}`}
                    className="flex items-center gap-0.5 text-sm font-medium text-teal-600 hover:underline"
                  >
                    See Doctor
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Departments */}
      <section id="departments" className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Find Your Doctor From {shownDepartments.length}+ Clinical Areas</h2>
          <Link href="/doctors" className="text-sm font-medium text-teal-600 hover:underline">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {shownDepartments.map((dept) => (
            <Link
              key={dept.name}
              href={`/doctors?department=${encodeURIComponent(dept.name)}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border bg-background px-4 py-7 text-center transition-all hover:border-teal-600 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <dept.icon className="h-10 w-10 text-teal-600" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">{dept.name}</p>
                <p className="text-xs text-muted-foreground">{dept.subtitle}</p>
              </div>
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

        <div
          className="rounded-2xl border p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          onMouseEnter={() => setTestimonialPaused(true)}
          onMouseLeave={() => setTestimonialPaused(false)}
        >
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
                aria-current={slide === i}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
