export interface Doctor {
  _id: string;
  operatorId: string;
  name: string;
  department: string;
  specialization: string;
  licenseNumber: string;
  city: string;
  clinicName: string;
  experienceYears: number;
  fee: number;
  rating: number;
  reviewCount: number;
  // Real patient-feedback aggregates (fall back to rating/reviewCount when 0)
  avgRating?: number;
  ratingCount?: number;
  avatarUrl?: string;
  isVerified: boolean;
  isSuspended: boolean;
}

export interface DoctorSlot {
  _id: string;
  operatorId: string;
  date: string; // YYYY-MM-DD
  startMinutes: number;
  endMinutes: number;
  fee: number;
  mode: "IN_PERSON" | "ONLINE";
  status: "OPEN" | "LOCKED" | "BOOKED";
}

export interface Appointment {
  _id: string;
  patientId: string;
  operatorId: string;
  doctorId?: string;
  doctorName?: string;
  patientName?: string;
  department?: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  fee: number;
  mode: "IN_PERSON" | "ONLINE";
  status: "PENDING_PAYMENT" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
  tranId?: string;
  symptoms?: string;
  prescription?: string;
  consultationNotes?: string;
  attended?: boolean;
  rating?: number | null;
  review?: string;
  ratedAt?: string | null;
  createdAt: string;
}

export function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/**
 * What to show as a specialist's rating: the real patient aggregates
 * (avgRating/ratingCount) once any visit has been rated, otherwise the
 * seeded catalog values. avg is null only when the doctor has no rating
 * at all — callers apply their own final fallback (e.g. the homepage 4.9).
 */
export function displayDoctorRating(doc: {
  rating?: number | null;
  reviewCount?: number;
  avgRating?: number;
  ratingCount?: number;
}): { avg: number | null; count: number } {
  if ((doc.ratingCount ?? 0) > 0) {
    return { avg: doc.avgRating ?? 0, count: doc.ratingCount ?? 0 };
  }
  return { avg: doc.rating ?? null, count: doc.reviewCount ?? 0 };
}

export interface PaymentTransaction {
  _id: string;
  appointmentId: string;
  tranId: string;
  gateway: "SSLCOMMERZ" | "STRIPE";
  amount: number;
  currency: string;
  status: "PAID" | "UNPAID" | "FAILED" | "REFUNDED" | "CANCELLED";
  patientName?: string;
  doctorName?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  createdAt: string;
}

export interface AdminUserRecord {
  _id: string;
  name: string;
  email: string;
  role: "USER" | "OPERATOR" | "ADMIN";
  isSuspended: boolean;
  createdAt: string;
}

export interface DoctorApplication extends Doctor {
  licenseDocumentUrl?: string;
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason?: string;
}

export interface TopSpecialtyStat {
  department: string;
  bookings: number;
  revenue: number;
}

export interface DepartmentRecord {
  _id: string;
  name: string;
  doctorCount: number;
}

export interface SupportTicket {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
}