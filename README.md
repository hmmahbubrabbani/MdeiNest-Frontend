# MediNest — Frontend

> Patient-facing web client for **MediNest**, an online doctor-appointment platform for Bangladesh.

MediNest lets patients discover verified specialists, view their real-time free slots, book and pay for appointments online, and rate the doctor afterwards. Doctors (operators) manage their own profile, weekly schedule, slot grid and patient queue, while administrators approve doctors and watch platform-wide analytics. This repository contains the **Next.js** application; the API lives in [`MediNest-Backend`](https://github.com/hmmahbubrabbani/MediNest-Backend).

## Live Deployment

| | URL |
|---|---|
| **Frontend (Vercel)** | `https://medinest-frontend.vercel.app` |
| **Backend API (Vercel)** | `https://medi-nest-backend.vercel.app/api/v1` |
| **API health check** | `https://medi-nest-backend.vercel.app/api/v1/health` → `{"ok":true,"service":"medinest-server"}` |

Both projects are deployed on Vercel and kept in sync by two environment variables — changing either one without the other breaks login:

- Frontend project → `NEXT_PUBLIC_API_URL=https://medi-nest-backend.vercel.app/api/v1` (no trailing slash)
- Backend project → `CLIENT_URL=https://medinest-frontend.vercel.app` (the exact origin CORS allows; comma-separate extra origins if needed)

## Test Credentials

All three accounts below are live in the production database (verified with `POST /api/v1/auth/login`), so you can sign in at `https://medinest-frontend.vercel.app` right away. For local development against your own database, run `npm run seed` in the backend repository first (see its README).

| Role | Email | Password | Dashboard |
|---|---|---|---|
| **Admin** | `admin@medinest.local` | `AdminPass123` | `/dashboard/admin` |
| **Doctor / Operator** | `doctor@medinest.local` | `DoctorPass123` | `/dashboard/operator` |
| **Patient** | `patient@medinest.local` | `PatientPass123` | `/dashboard/patient` |

Additional operator logins for every seeded specialist (`spec01@medinest.local` … `spec25@medinest.local`) use the password `DoctorPass123`.

## Local Setup

**Prerequisites:** Node.js 20+ and the [MediNest backend](https://github.com/hmmahbubrabbani/MediNest-Backend) running locally (default `http://localhost:5000`).

```bash
# 1. Clone and install
git clone https://github.com/hmmahbubrabbani/MdeiNest-Frontend.git
cd MdeiNest-Frontend
npm install

# 2. Configure environment
copy .env.example .env.local      # Windows:  cp .env.example .env.local  on macOS/Linux
# then edit .env.local (see table below)

# 3. Run
npm run dev                       # http://localhost:3000
```

### Environment variables (`.env.local`)

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | Backend base URL, e.g. `http://localhost:5000/api/v1` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | for payments | Stripe `pk_test_…` key |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | optional | Google Sign-In client ID |
| `NEXT_PUBLIC_IMGBB_API_KEY` | optional | ImgBB key for photo uploads |

All keys are exposed to the browser only because they are prefixed `NEXT_PUBLIC_` — never put secrets (Stripe **secret** key, DB URIs, JWT secret) here.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

## Key Features

**Patients**
- Browse specialists by department (Cardiology, Neurology, Orthopedics, Pediatrics, Dermatology, Gynecology) with search, city and fee filters
- Doctor profile with experience, BMDC number, rating, workplace and a reference-style booking header
- Rolling **7-day slot grid** that only shows slots from *now* onward and auto-refreshes as days pass
- Book with symptoms → Stripe checkout → instant confirmation
- Personal appointment history, payment status and **one-way doctor rating** (patients rate doctors; ratings never overwrite seeded catalog scores)
- AI triage assistant for symptom guidance

**Doctors / Operators**
- Create and manage their own doctor profile (including license document)
- Weekly schedule builder and per-day slot generation
- Patient queue with start/complete/cancel transitions
- Revenue and booking analytics for their own practice

**Administrators**
- Doctor verification queue (approve / reject with a locked decided state)
- User management and platform transaction audit
- **All-bookings oversight** — every appointment on the platform with status and payment state
- **Department management** — add or remove platform categories (blocked while doctors still belong to one); the live list drives search filters, homepage cards, signup forms, and AI triage
- Global analytics across all doctors, departments and payments

**Platform**
- **Login wall** — every route except the homepage (plus `/login` and `/register`) requires a signed-in session; guests are redirected to the login page and return to their intended page after signing in
- Cookie-based JWT auth that survives page refreshes and hard reloads
- CORS locked to the configured frontend origin with credentials enabled
- Toast notifications (Sonner) everywhere — zero browser `alert()`/`confirm()`/`prompt()`

## Tech Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · React Hook Form + Zod · TanStack-style data fetching via fetch · Sonner · Framer Motion · Stripe.js · Lucide icons

## Related Repositories

- Backend: [hmmahbubrabbani/MediNest-Backend](https://github.com/hmmahbubrabbani/MediNest-Backend)
