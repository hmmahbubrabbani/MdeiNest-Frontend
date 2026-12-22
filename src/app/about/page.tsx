const ADVISORY_TEAM = [
  { name: "Dr. Farida Karim", role: "Chief Medical Advisor", credential: "MBBS, FCPS (Medicine) — 18 yrs clinical practice" },
  { name: "Dr. Rafiq Hasan", role: "Cardiology Advisor", credential: "MD, FACC — interventional cardiology" },
  { name: "Dr. Sabina Yeasmin", role: "Pediatrics Advisor", credential: "MBBS, DCH, FCPS (Pediatrics)" },
  { name: "Dr. Imran Chowdhury", role: "Quality & Safety Advisor", credential: "MPH — hospital quality accreditation" },
];

const PARTNER_CENTERS = [
  { name: "Green Life Hospital", city: "Dhaka", specialty: "Multi-specialty" },
  { name: "United Hospital", city: "Dhaka", specialty: "Cardiology & Internal Medicine" },
  { name: "Evercare Hospital", city: "Dhaka", specialty: "Multi-specialty" },
  { name: "Square Hospitals", city: "Dhaka", specialty: "Neurology & Orthopedics" },
  { name: "Ibn Sina Medical College", city: "Dhaka", specialty: "General Medicine" },
  { name: "Chittagong Medical Center", city: "Chattogram", specialty: "Pediatrics & Dermatology" },
];

import { AuthGuard } from "@/components/auth/auth-guard";

export default function AboutPage() {
  return (
    <AuthGuard>
      <AboutContent />
    </AuthGuard>
  );
}

function AboutContent() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">About MediNest</h1>
        <p className="text-muted-foreground max-w-3xl">
          MediNest connects patients with verified specialists, transparent consultation slots, digital prescriptions,
          and AI-assisted department routing.
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border p-6 space-y-2">
          <h2 className="font-semibold">Vision</h2>
          <p className="text-sm text-muted-foreground">Guaranteed, frictionless specialist access across urban and regional clinics.</p>
        </div>
        <div className="rounded-2xl border p-6 space-y-2">
          <h2 className="font-semibold">Mission</h2>
          <p className="text-sm text-muted-foreground">Eliminate double bookings, opaque fees, and scattered patient records.</p>
        </div>
        <div className="rounded-2xl border p-6 space-y-2">
          <h2 className="font-semibold">Clinical Standards</h2>
          <p className="text-sm text-muted-foreground">Manual license review by admins, audit-logged payments, and safety-first triage.</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-xl font-bold">Healthcare Advisory Team</h2>
          <p className="text-sm text-muted-foreground max-w-3xl">
            Our clinical advisors review specialist credentials, triage protocols, and consultation quality across the platform.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ADVISORY_TEAM.map((member) => (
            <div key={member.name} className="rounded-2xl border p-5 space-y-1.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-teal-600/10 text-sm font-bold text-teal-600">
                {member.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
              </span>
              <h3 className="font-semibold text-sm">{member.name}</h3>
              <p className="text-xs font-medium text-teal-600">{member.role}</p>
              <p className="text-xs text-muted-foreground">{member.credential}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-xl font-bold">Partner Medical Centers</h2>
          <p className="text-sm text-muted-foreground max-w-3xl">
            Verified hospitals and clinics whose specialists and consultation slots are bookable through MediNest.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PARTNER_CENTERS.map((center) => (
            <div key={center.name} className="rounded-2xl border p-5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="font-semibold text-sm">{center.name}</h3>
                <p className="text-xs text-muted-foreground">{center.city} · {center.specialty}</p>
              </div>
              <span className="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium text-teal-600">Verified</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}