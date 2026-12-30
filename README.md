# CareIQ with Sovereign Prompt Shield

**Clinical intelligence for the safety net.**

CareIQ is the FQHC-focused build of the Sovereign Health OS platform, tailored for federally qualified health centers and the community health workforce.

**Live app:** [care-iq-os.vercel.app](https://care-iq-os.vercel.app) (the clinic demo uses fictional patients)

## What is in this repo

- **Patient onboarding and dashboard** (`/onboard`, `/dashboard`): profile, health history, manual lab entry, and lab file upload with a lab PDF parser.
- **Clinic staff area** (`/clinic`): staff sign-in, clinic setup, invites, appointments, alerts, and follow-ups. A staff session is created only when the email matches a `clinic_staff` row.
- **UDS care gap panel** (`/clinic/uds`): CMS165 blood pressure, CMS122 A1C over 9%, CMS125 breast, CMS130 colorectal, and CMS124 cervical cancer screening, CMS2 depression screening, CMS138 tobacco, CMS347 statin therapy, and CMS951 kidney health evaluation. Logic tested against the measure specs, not certified eCQM software.
- **Care circle invites** so family members can be connected to a patient.
- **Wearable routes**, including a Withings connection that sits behind `WITHINGS_ENABLED` (default off).
- **Clinic demo** with fictional patients (`/demo`).

## What the Shield does

- Intercepts AI insight requests at `/api/shield`.
- Scans the typed question and any client context for identifier patterns.
- Blocks the model call when the scan is CRITICAL (for example a Social Security number or a labeled medical record number).
- Does not send the typed question to the model.
- Builds a reduced summary from server data: age as a decade, a location placeholder, allow-listed condition and vital names, and wearable numbers with shifted dates.
- Replaces the stored patient name and detected identifiers before the call.
- Writes an audit row without the raw question.

This reduces identifiers. It does not prove that every possible identifier was removed. The scanner is a set of patterns for Safe Harbor categories, not a guarantee that all 18 identifier types were found. It is not a certification of regulatory compliance.

Model calls are off unless the server flag `CAREIQ_AI_ENABLED` is exactly `true`. When enabled, the model call is Anthropic inference. This repository does not train a model on patient data.

## Data and security

- **Database:** Neon Postgres, accessed server-side with `@neondatabase/serverless` using `DATABASE_URL`.
- **Sign-in:** sessions signed with `AUTH_SECRET`; existing password hashes are verified with bcryptjs.
- **Encryption:** stored PHI is encrypted at rest with AES-256-GCM on the application server. The key is in the server environment. The patient-key (on-device) encryption path in `docs/` is behind a flag that is off, so it is not a live feature.
- **Audit:** append-only access log. Every view and change of patient data records who, which clinic, which patients, and which screen. A staff view that cannot be logged is not shown. See `docs/ACCESS-LOG.md`.

## Run locally

```bash
git clone https://github.com/matpcul-tech/CareIQ.git
cd CareIQ
npm install
cp .env.example .env.local   # set DATABASE_URL, AUTH_SECRET, ENCRYPTION_KEY and the other values you need
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm test` | Sends synthetic identifiers through the Shield and fails if a forbidden compliance phrase returns in the tree |
| `npm run bootstrap:clinic-admin` | One-time script that creates the first clinic admin (see below) |

## Deploy

1. Push to GitHub.
2. Import the repository on vercel.com.
3. In Settings, then Environment Variables, add `DATABASE_URL`, `AUTH_SECRET`, and the other variables the app needs.
4. Redeploy.

## Clinic staff

Patients sign in at `/onboard`. Clinic staff sign in at `/clinic`.

The first clinic admin is created with a one-time script, not from the patient app:

```
CLINIC_BOOTSTRAP_ENABLED=1 \
CLINIC_BOOTSTRAP_EMAIL=admin@example.org \
CLINIC_BOOTSTRAP_CLINIC_NAME="Example FQHC" \
CLINIC_BOOTSTRAP_DISPLAY_NAME="Clinic Admin" \
npm run bootstrap:clinic-admin
```

Apply migrations `0010` and `0011` before the first run. The script prints the clinic id.

Set `RESEND_API_KEY` if staff invite mail should be sent by Resend.

After the admin signs in, they can invite a provider, care manager, or front desk teammate from `/clinic`. Each staff session is limited to that person's clinic.

## Demo the Shield

In the AI tab, try these prompts:

- "My SSN is 123-45-6789" flags CRITICAL and blocks the model call.
- "Call Dr. Smith at 555-123-4567" flags HIGH. The typed text is not sent. The summary is still reduced.
- "Explain my LDL risk" passes the scan. The model sees the reduced summary, not the sentence you typed.

Then open Clinical, then Shield, to view hashes and scores. The raw question is not shown.

## Tech stack

Next.js 14, React 18, TypeScript, Tailwind CSS, Neon Postgres, bcryptjs, Zod, Recharts, Resend, Anthropic SDK. Deployed on Vercel.

*Sovereign Shield Technologies LLC, Project CareIQ*
