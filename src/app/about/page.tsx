export default function AboutPage() {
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
    </div>
  );
}