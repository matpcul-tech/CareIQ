"use client";

import { DeviceLockedError, fetchTransport, NotEnrolledError, saveEncryptedForm } from "@/lib/e2e/forms";
import { IndexedDbKeyStore } from "@/lib/e2e/keystore";
import type { FormCategory } from "@/lib/e2e/scoring";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ADULT_A1C_PROMPT, adultA1cPrompt } from "@/lib/a1c-prompt";
import { formToPayload, initialFormState, type SavedHistory } from "@/lib/history-form";
import WearableUpload from "@/components/WearableUpload";

const MEPA_FIELDS = [
  { key: "oliveOilPerDay", label: "Olive oil, servings per day (1 tablespoon)" },
  { key: "leafyVegetablesPerWeek", label: "Green leafy vegetables, servings per week" },
  { key: "otherVegetablesPerDay", label: "Other vegetables, servings per day" },
  { key: "berriesPerWeek", label: "Berries, servings per week" },
  { key: "otherFruitPerDay", label: "Other fruit, servings per day" },
  { key: "redMeatPerWeek", label: "Red meat, hamburger, bacon, or sausage, servings per week" },
  { key: "fishPerWeek", label: "Fish, not fried, servings per week" },
  { key: "chickenPerWeek", label: "Chicken, not fried, servings per week" },
  { key: "cheesePerWeek", label: "Full-fat cheese, servings per week" },
  { key: "butterPerWeek", label: "Butter or cream, servings per week" },
  { key: "beansPerWeek", label: "Beans, servings per week" },
  { key: "wholeGrainsPerDay", label: "Whole grains, servings per day" },
  { key: "sweetsPerWeek", label: "Sweets, pastries, cookies, or cakes, servings per week" },
  { key: "nutsPerWeek", label: "Nuts, servings per week" },
  { key: "fastFoodPerWeek", label: "Fast food meals per week" },
  { key: "alcoholPerDay", label: "Alcohol, servings per day" },
] as const;

const CONDITIONS = [
  { value: "diabetes", label: "Diabetes" },
  { value: "hypertension", label: "Hypertension" },
  { value: "heart_disease", label: "Heart disease" },
  { value: "obesity", label: "Obesity" },
  { value: "asthma", label: "Asthma" },
  { value: "kidney_disease", label: "Kidney disease" },
  { value: "cancer", label: "Cancer" },
  { value: "other", label: "Other" },
] as const;

const DEVICES = [
  { name: "Fitbit", summary: "Account, then Settings, then Data Export, then request archive (JSON)." },
  { name: "Apple Watch", summary: "Health app, profile, then Export All Health Data (export.xml inside zip)." },
  { name: "Garmin", summary: "Garmin Connect, Account Management, then Export Your Data (CSV)." },
  { name: "Samsung Health", summary: "Samsung Health app, Settings, then Download personal data (CSV)." },
  { name: "Google Fit", summary: "Google Takeout, select Fit, then Export (JSON)." },
];

const MAGIC_COOLDOWN_SECONDS = 60;
const MAGIC_COOLDOWN_STORAGE_KEY = "sov_magic_last_send_at";

type Cat = "metabolic" | "cardiovascular" | "organ" | "blood" | "hormonal" | "longevity" | "cognitive";
interface FormSpec { key: string; cat: Cat; label: string; unit: string; step: string; placeholder: string; }
const BIOMARKER_FORM_SPECS: FormSpec[] = [
  // metabolic
  { key: "fasting_glucose", cat: "metabolic", label: "Fasting Glucose", unit: "mg/dL", step: "1", placeholder: "e.g. 85" },
  { key: "fasting_insulin", cat: "metabolic", label: "Fasting Insulin", unit: "µIU/mL", step: "0.1", placeholder: "e.g. 5.2" },
  { key: "homa_ir", cat: "metabolic", label: "HOMA-IR", unit: "", step: "0.01", placeholder: "e.g. 1.20" },
  { key: "a1c", cat: "metabolic", label: "A1C", unit: "%", step: "0.1", placeholder: "e.g. 5.3" },
  { key: "uric_acid", cat: "metabolic", label: "Uric Acid", unit: "mg/dL", step: "0.1", placeholder: "e.g. 5.0" },
  // cardiovascular
  { key: "ldl", cat: "cardiovascular", label: "LDL Cholesterol", unit: "mg/dL", step: "1", placeholder: "e.g. 110" },
  { key: "hdl", cat: "cardiovascular", label: "HDL Cholesterol", unit: "mg/dL", step: "1", placeholder: "e.g. 55" },
  { key: "total_cholesterol", cat: "cardiovascular", label: "Total Cholesterol", unit: "mg/dL", step: "1", placeholder: "e.g. 180" },
  { key: "triglycerides", cat: "cardiovascular", label: "Triglycerides", unit: "mg/dL", step: "1", placeholder: "e.g. 130" },
  { key: "apob", cat: "cardiovascular", label: "ApoB", unit: "mg/dL", step: "1", placeholder: "e.g. 90" },
  { key: "lpa", cat: "cardiovascular", label: "Lp(a)", unit: "nmol/L", step: "1", placeholder: "e.g. 25" },
  { key: "hs_crp", cat: "cardiovascular", label: "hs-CRP", unit: "mg/L", step: "0.01", placeholder: "e.g. 0.40" },
  { key: "homocysteine", cat: "cardiovascular", label: "Homocysteine", unit: "µmol/L", step: "0.1", placeholder: "e.g. 8.0" },
  { key: "vldl", cat: "cardiovascular", label: "VLDL", unit: "mg/dL", step: "1", placeholder: "e.g. 18" },
  // organ
  { key: "egfr", cat: "organ", label: "eGFR", unit: "mL/min", step: "1", placeholder: "e.g. 95" },
  { key: "creatinine", cat: "organ", label: "Creatinine", unit: "mg/dL", step: "0.01", placeholder: "e.g. 0.95" },
  { key: "bun", cat: "organ", label: "BUN", unit: "mg/dL", step: "1", placeholder: "e.g. 12" },
  { key: "uacr", cat: "organ", label: "Urine Albumin-Creatinine Ratio", unit: "mg/g", step: "1", placeholder: "e.g. 12" },
  { key: "alt", cat: "organ", label: "ALT", unit: "U/L", step: "1", placeholder: "e.g. 18" },
  { key: "ast", cat: "organ", label: "AST", unit: "U/L", step: "1", placeholder: "e.g. 18" },
  { key: "albumin", cat: "organ", label: "Albumin", unit: "g/dL", step: "0.1", placeholder: "e.g. 4.6" },
  { key: "bilirubin", cat: "organ", label: "Bilirubin", unit: "mg/dL", step: "0.01", placeholder: "e.g. 0.7" },
  // blood
  { key: "wbc", cat: "blood", label: "WBC", unit: "K/µL", step: "0.1", placeholder: "e.g. 6.0" },
  { key: "rbc", cat: "blood", label: "RBC", unit: "M/µL", step: "0.01", placeholder: "e.g. 4.80" },
  { key: "hemoglobin", cat: "blood", label: "Hemoglobin", unit: "g/dL", step: "0.1", placeholder: "e.g. 14.0" },
  { key: "hematocrit", cat: "blood", label: "Hematocrit", unit: "%", step: "0.1", placeholder: "e.g. 42" },
  { key: "platelets", cat: "blood", label: "Platelets", unit: "K/µL", step: "1", placeholder: "e.g. 250" },
  { key: "ferritin", cat: "blood", label: "Ferritin", unit: "ng/mL", step: "1", placeholder: "e.g. 80" },
  { key: "vitamin_b12", cat: "blood", label: "Vitamin B12", unit: "pg/mL", step: "1", placeholder: "e.g. 600" },
  // hormonal
  { key: "testosterone_total", cat: "hormonal", label: "Testosterone (Total)", unit: "ng/dL", step: "1", placeholder: "e.g. 700" },
  { key: "testosterone_free", cat: "hormonal", label: "Testosterone (Free)", unit: "pg/mL", step: "0.1", placeholder: "e.g. 20.0" },
  { key: "dhea_s", cat: "hormonal", label: "DHEA-S", unit: "µg/dL", step: "1", placeholder: "e.g. 280" },
  { key: "cortisol_am", cat: "hormonal", label: "Cortisol (AM)", unit: "µg/dL", step: "0.1", placeholder: "e.g. 12.0" },
  { key: "igf1", cat: "hormonal", label: "IGF-1", unit: "ng/mL", step: "1", placeholder: "e.g. 150" },
  { key: "tsh", cat: "hormonal", label: "TSH", unit: "mIU/L", step: "0.01", placeholder: "e.g. 1.50" },
  { key: "vitamin_d", cat: "hormonal", label: "Vitamin D", unit: "ng/mL", step: "1", placeholder: "e.g. 60" },
  { key: "omega3_index", cat: "hormonal", label: "Omega-3 Index", unit: "%", step: "0.1", placeholder: "e.g. 8.0" },
  // longevity
  { key: "biological_age_estimate", cat: "longevity", label: "Biological Age", unit: "yrs", step: "0.1", placeholder: "e.g. 38.5" },
  { key: "grip_strength", cat: "longevity", label: "Grip Strength", unit: "kg", step: "1", placeholder: "e.g. 45" },
  { key: "vo2_max", cat: "longevity", label: "VO2 Max", unit: "mL/kg/min", step: "0.1", placeholder: "e.g. 50.0" },
  { key: "resting_hr", cat: "longevity", label: "Resting HR", unit: "bpm", step: "1", placeholder: "e.g. 58" },
  { key: "hrv", cat: "longevity", label: "HRV", unit: "ms", step: "1", placeholder: "e.g. 65" },
  { key: "sleep_score", cat: "longevity", label: "Sleep Score", unit: "/100", step: "1", placeholder: "e.g. 85" },
  { key: "stress_score", cat: "longevity", label: "Stress Score", unit: "/100", step: "1", placeholder: "e.g. 25" },
  // cognitive
  { key: "memory_score", cat: "cognitive", label: "Memory", unit: "/100", step: "1", placeholder: "e.g. 85" },
  { key: "processing_speed", cat: "cognitive", label: "Processing Speed", unit: "/100", step: "1", placeholder: "e.g. 80" },
  { key: "executive_function", cat: "cognitive", label: "Executive Function", unit: "/100", step: "1", placeholder: "e.g. 80" },
];
const CAT_TITLES: Record<Cat, string> = {
  metabolic: "Metabolic",
  cardiovascular: "Cardiovascular",
  organ: "Organ Function",
  blood: "Blood",
  hormonal: "Hormonal",
  longevity: "Longevity",
  cognitive: "Cognitive",
};
const CAT_ORDER: Cat[] = ["metabolic", "cardiovascular", "organ", "blood", "hormonal", "longevity", "cognitive"];

function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(/(?:^|;\s*)sov_csrf=([^;]+)/);
  if (!m) return "";
  return decodeURIComponent(m[1]).split(".")[0];
}

async function postJson(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": getCsrfToken(),
    },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
}

async function postForm(path: string, form: FormData): Promise<Response> {
  return fetch(path, {
    method: "POST",
    headers: { "x-csrf-token": getCsrfToken() },
    body: form,
    credentials: "same-origin",
  });
}

const SETUP_MESSAGE = "Set up encryption on this device first. Open /secure-setup to save your recovery code, then come back.";

/**
 * While NEXT_PUBLIC_CAREIQ_CLIENT_ENC_V1 is on, forms are encrypted on this device and saved to
 * /api/e2e/entries; LE8 band and alert severity are computed here. While off, the legacy route is used.
 */
async function saveForm(enc: boolean, path: string, category: FormCategory, payload: unknown): Promise<{ ok: boolean; setup?: boolean }> {
  if (!enc) return { ok: (await postJson(path, payload)).ok };
  try {
    await saveEncryptedForm(category, payload, { transport: fetchTransport, keystore: new IndexedDbKeyStore() });
    return { ok: true };
  } catch (e) {
    if (e instanceof NotEnrolledError || e instanceof DeviceLockedError) return { ok: false, setup: true };
    return { ok: false };
  }
}

export default function OnboardClient(props: {
  initialStep: number;
  authenticated: boolean;
  expired: boolean;
  linkError: boolean;
  savedHistory?: SavedHistory | null;
  encEnabled?: boolean;
}) {
  const enc = props.encEnabled === true;
  const router = useRouter();
  const [step, setStep] = useState<number>(props.initialStep);
  const [banner, setBanner] = useState<string>(() => {
    if (props.expired) return "Your session timed out. Please sign in again.";
    if (props.linkError) return "That sign-in link is invalid or expired.";
    return "";
  });

  return (
    <main className="px-4 py-8 sm:py-12">
      <header className="mx-auto mb-6 flex max-w-2xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-xl text-base"
            style={{ background: "linear-gradient(135deg, #00d4b8, #8060cc)" }}
          >
            +
          </span>
          <div className="flex flex-col leading-tight text-left">
            <span className="font-display text-base font-bold text-ink">CareIQ</span>
            <span className="font-mono text-[8px] uppercase tracking-[0.22em] text-sov-teal">
              Encrypted Patient Onboarding
            </span>
          </div>
        </div>
        <div className="zk-shield-pill" aria-label="Prompt Shield active">
          <span className="zk-shield-dot" aria-hidden /> SHIELD ON
        </div>
      </header>

      <Stepper step={step} />

      {banner && (
        <div className="alert-warn mx-auto mt-4 max-w-2xl">{banner}</div>
      )}

      <section className="mx-auto mt-6 max-w-2xl card sm:p-7">
        {step === 1 && <Step1Email />}
        {step === 2 && (
          <Step2Profile enc={enc} authenticated={props.authenticated} onDone={() => setStep(3)} />
        )}
        {step === 3 && (
          <Step3History enc={enc} authenticated={props.authenticated} saved={props.savedHistory ?? null} onDone={() => setStep(4)} />
        )}
        {step === 4 && (
          <Step4Upload
            enc={enc}
            authenticated={props.authenticated}
            onDone={() => router.push("/dashboard")}
          />
        )}
      </section>

      <footer className="mx-auto mt-6 max-w-2xl text-center font-mono text-[10px] uppercase leading-relaxed tracking-[0.18em] text-ink-mute">
        <div>AES-256-GCM encrypted &middot; Sovereign infrastructure</div>
      </footer>
    </main>
  );
}

function Stepper({ step }: { step: number }) {
  const labels = ["Email", "Profile", "Health history", "Data upload"];
  const total = labels.length;
  const pct = Math.max(0, Math.min(100, ((step - 1) / (total - 1)) * 100));
  return (
    <div className="mx-auto max-w-2xl">
      <ol className="flex items-start justify-between gap-2 px-2">
        {labels.map((label, i) => {
          const idx = i + 1;
          const active = idx === step;
          const done = idx < step;
          const pillClasses = [
            "step-pill",
            active ? "step-pill-on" : done ? "step-pill-done" : "",
          ].filter(Boolean).join(" ");
          const labelClasses = [
            "mt-1.5 text-center text-[10px] font-mono uppercase tracking-[0.14em]",
            active ? "text-sov-gold" : done ? "text-ink-soft" : "text-ink-mute",
          ].join(" ");
          return (
            <li key={label} className="flex flex-1 flex-col items-center">
              <span className={pillClasses} aria-current={active ? "step" : undefined}>
                {idx}
              </span>
              <span className={labelClasses}>{label}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 px-2">
        <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-ink-mute">
          <span>Step {step} of {total}</span>
          <span>{Math.round(pct)}%</span>
        </div>
      </div>
    </div>
  );
}

function formatCooldown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function readStoredCooldown(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(MAGIC_COOLDOWN_STORAGE_KEY);
    const last = Number(raw || "");
    if (!Number.isFinite(last) || last <= 0) return 0;
    const elapsed = Math.floor((Date.now() - last) / 1000);
    const remaining = MAGIC_COOLDOWN_SECONDS - elapsed;
    return remaining > 0 ? remaining : 0;
  } catch {
    return 0;
  }
}

function writeCooldownStart() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MAGIC_COOLDOWN_STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore quota / privacy mode errors; UI cooldown still applies in-memory
  }
}

function Step1Email() {
  const [email, setEmail] = useState("");
  const [sentEmail, setSentEmail] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const remaining = readStoredCooldown();
    if (remaining > 0) {
      setCooldown(remaining);
      setSentEmail((prev) => prev || "your email");
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((c) => {
        const next = c - 1;
        if (next <= 0) {
          window.clearInterval(id);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function send(targetEmail: string) {
    if (busy) return;
    if (cooldown > 0) return;
    setBusy(true);
    setError("");
    try {
      const res = await postJson("/api/auth/magic-link", { email: targetEmail });
      if (!res.ok) {
        setError("Unable to send link. Please wait a moment and try again.");
      } else {
        setSentEmail(targetEmail);
        writeCooldownStart();
        setCooldown(MAGIC_COOLDOWN_SECONDS);
      }
    } catch {
      setError("Unable to send link. Please wait a moment and try again.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    send(email);
  }

  function onResend() {
    const target = email || sentEmail;
    if (!target || target === "your email") {
      setError("Please re-enter your email to resend.");
      return;
    }
    send(target);
  }

  const inCooldown = cooldown > 0;
  const sendDisabled = busy || !email || inCooldown;

  if (!sentEmail && !inCooldown) {
    return (
      <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
        <h1 className="text-2xl font-bold">Welcome</h1>
        <p className="text-ink-soft">
          Enter your email to receive a one-time sign-in link. We never store passwords.
        </p>
        <label htmlFor="email" className="field-label">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field-input"
          placeholder="you@example.com"
        />
        <button type="submit" disabled={sendDisabled} className="btn-primary mt-2">
          {busy ? "Sending..." : "Send sign-in link"}
        </button>
        {error && <div className="alert-error">{error}</div>}
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Check your email</h1>
      <p className="text-ink-soft">
        We sent a sign-in link to{" "}
        <span className="font-semibold text-ink">{sentEmail}</span>.
      </p>
      <div className="alert-success">
        Check your email. If you don&rsquo;t see it, check your spam folder. Please
        wait 60 seconds before requesting another link.
      </div>

      {inCooldown ? (
        <div
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-ink-soft"
          aria-live="polite"
        >
          Resend available in <span className="font-mono font-semibold text-ink">{formatCooldown(cooldown)}</span>
        </div>
      ) : (
        <button type="button" onClick={onResend} disabled={busy} className="btn-secondary">
          {busy ? "Sending..." : "Resend link"}
        </button>
      )}

      <details className="mt-1 rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-ink">
          Use a different email
        </summary>
        <div className="mt-2 flex flex-col gap-2">
          <label className="field-label" htmlFor="email-alt">Email</label>
          <input
            id="email-alt"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field-input"
            placeholder="you@example.com"
          />
          <button
            type="button"
            onClick={() => send(email)}
            disabled={!email || busy || inCooldown}
            className="btn-primary"
          >
            {busy ? "Sending..." : "Send to this email"}
          </button>
        </div>
      </details>

      {error && <div className="alert-error">{error}</div>}
    </div>
  );
}

function Step2Profile({
  enc,
  authenticated,
  onDone,
}: {
  authenticated: boolean;
  onDone: () => void;
  enc: boolean;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [sex, setSex] = useState<"male" | "female" | "">("");
  const [community, setCommunity] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!authenticated) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Sign in required</h1>
        <p className="mt-2 text-ink-soft">Please complete the email step to continue.</p>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await saveForm(enc, "/api/onboard/profile", "profile", {
        firstName,
        lastName,
        dateOfBirth: dob,
        sex: sex || undefined,
        communityAffiliation: community || undefined,
      });
      if (!res.ok) {
        setErr(res.setup ? SETUP_MESSAGE : "Could not save your profile. Please review your entries.");
      } else {
        onDone();
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Your profile</h1>
      <p className="text-ink-soft">
        {enc ? "Encrypted on this device before it is sent." : "Encrypted on the server before storage."} Community affiliation is optional and never required.
      </p>
      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[180px]">
          <label className="field-label">First name</label>
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            maxLength={80}
            className="field-input"
          />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="field-label">Last name</label>
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            maxLength={80}
            className="field-input"
          />
        </div>
      </div>
      <label className="field-label">Date of birth</label>
      <input
        type="date"
        value={dob}
        onChange={(e) => setDob(e.target.value)}
        required
        className="field-input"
      />
      <div>
        <label className="field-label" htmlFor="profile-sex">Sex</label>
        <select
          id="profile-sex"
          value={sex}
          onChange={(e) => setSex(e.target.value as "male" | "female" | "")}
          className="field-input"
        >
          <option value="">Prefer not to say</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
        <p className="mt-1 text-xs text-ink-soft">
          Used by the longevity panel to resolve sex-dependent reference ranges. Optional.
        </p>
      </div>
      {adultA1cPrompt(dob, new Date()) && (
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-ink">
          {ADULT_A1C_PROMPT}
        </p>
      )}
      <label className="field-label">Community affiliation (optional)</label>
      <input
        value={community}
        onChange={(e) => setCommunity(e.target.value)}
        maxLength={120}
        className="field-input"
        placeholder="Health center, neighborhood, or community group (optional)"
      />
      <button type="submit" disabled={busy} className="btn-primary mt-2">
        {busy ? "Saving..." : "Continue"}
      </button>
      {err && <div className="alert-error">{err}</div>}
    </form>
  );
}

function Step3History({
  enc,
  authenticated,
  saved,
  onDone,
}: {
  authenticated: boolean;
  saved: SavedHistory | null;
  onDone: () => void;
  enc: boolean;
}) {
  const init = initialFormState(saved);
  const [conditions, setConditions] = useState<Set<string>>(new Set(init.conditions));
  const [meds, setMeds] = useState(init.meds);
  const [allergies, setAllergies] = useState(init.allergies);
  const [family, setFamily] = useState(init.family);
  const [moderate, setModerate] = useState(init.moderate);
  const [vigorous, setVigorous] = useState(init.vigorous);
  const [nicotine, setNicotine] = useState(init.nicotine);
  const [indoor, setIndoor] = useState(init.indoor);
  const [sleepHours, setSleepHours] = useState(init.sleepHours);
  const [lipidTreated, setLipidTreated] = useState(init.lipidTreated);
  const [bpTreated, setBpTreated] = useState(init.bpTreated);
  const [mepa, setMepa] = useState<Record<string, string>>(init.mepa);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!authenticated) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Sign in required</h1>
        <p className="mt-2 text-ink-soft">Please complete the email step to continue.</p>
      </div>
    );
  }

  function toggle(value: string) {
    setConditions((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const payload = formToPayload(
        {
          conditions: Array.from(conditions), meds, allergies, family, moderate, vigorous,
          nicotine, indoor, sleepHours, lipidTreated, bpTreated, mepa,
        },
        saved,
      );
      const res = await saveForm(enc, "/api/onboard/health-history", "health_history", payload);
      if (!res.ok) {
        setErr(res.setup ? SETUP_MESSAGE : "Could not save your health history. Please try again.");
      } else {
        onDone();
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Health history</h1>
      <p className="text-ink-soft">This stays encrypted at rest. You can edit or delete anytime.</p>

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-xs font-semibold text-ink-soft">Chronic conditions</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CONDITIONS.map((c) => (
            <label key={c.value} className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={conditions.has(c.value)}
                onChange={() => toggle(c.value)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center justify-between">
        <label className="field-label">Current medications</label>
        {meds && <RemoveButton label="Current medications" onClick={() => setMeds("")} />}
      </div>
      <textarea
        value={meds}
        onChange={(e) => setMeds(e.target.value)}
        maxLength={2000}
        rows={3}
        className="field-textarea"
      />

      <div className="flex items-center justify-between">
        <label className="field-label">Allergies</label>
        {allergies && <RemoveButton label="Allergies" onClick={() => setAllergies("")} />}
      </div>
      <textarea
        value={allergies}
        onChange={(e) => setAllergies(e.target.value)}
        maxLength={2000}
        rows={2}
        className="field-textarea"
      />

      <div className="flex items-center justify-between">
        <label className="field-label">Family history</label>
        {family && <RemoveButton label="Family history" onClick={() => setFamily("")} />}
      </div>
      <textarea
        value={family}
        onChange={(e) => setFamily(e.target.value)}
        maxLength={2000}
        rows={3}
        className="field-textarea"
      />

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-xs font-semibold text-ink-soft">Heart health questions</legend>
        <p className="mb-3 text-sm text-ink-soft">
          These answers stay in the encrypted record. They are the diet, activity, nicotine, and sleep questions used for the Heart Health Score. Talk with your care team before changing medicines. This is general information, not a diagnosis.
        </p>
        {saved && <p className="mb-2 text-xs text-ink-mute">Your saved answers are filled in. Use Remove to clear one.</p>}
        <label className="field-label">Moderate activity minutes in a usual week</label>
        <input value={moderate} onChange={(e) => setModerate(e.target.value)} type="number" min="0" className="field-input" />
        {moderate && <RemoveButton label="Moderate activity" onClick={() => setModerate("")} />}
        <label className="field-label mt-2">Vigorous activity minutes in a usual week</label>
        <input value={vigorous} onChange={(e) => setVigorous(e.target.value)} type="number" min="0" className="field-input" />
        {vigorous && <RemoveButton label="Vigorous activity" onClick={() => setVigorous("")} />}
        <label className="field-label mt-2">Nicotine</label>
        <select value={nicotine} onChange={(e) => setNicotine(e.target.value)} className="field-input">
          <option value="">Not answered</option>
          <option value="never">Never smoker</option>
          <option value="quit_5y_or_more">Former smoker, quit 5 years ago or more</option>
          <option value="quit_1_to_under_5y">Former smoker, quit 1 year up to less than 5 years</option>
          <option value="quit_under_1y_or_nds">Quit less than 1 year ago, or current inhaled nicotine product</option>
          <option value="current_smoker">Current smoker</option>
        </select>
        {nicotine && <RemoveButton label="Nicotine" onClick={() => setNicotine("")} />}
        <label className="field-label mt-2">Lives with someone who smokes indoors</label>
        <select value={indoor} onChange={(e) => setIndoor(e.target.value)} className="field-input">
          <option value="">Not answered</option>
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>
        {indoor && <RemoveButton label="Indoor smoker" onClick={() => setIndoor("")} />}
        <label className="field-label mt-2">Usual hours of sleep a night</label>
        <input value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} type="number" min="0" max="24" step="0.5" className="field-input" />
        {sleepHours && <RemoveButton label="Sleep" onClick={() => setSleepHours("")} />}
        <label className="field-label mt-2">Taking a medicine for cholesterol</label>
        <select value={lipidTreated} onChange={(e) => setLipidTreated(e.target.value)} className="field-input">
          <option value="">Not answered</option>
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>
        {lipidTreated && <RemoveButton label="Cholesterol medicine" onClick={() => setLipidTreated("")} />}
        <label className="field-label mt-2">Taking a medicine for blood pressure</label>
        <select value={bpTreated} onChange={(e) => setBpTreated(e.target.value)} className="field-input">
          <option value="">Not answered</option>
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>
        {bpTreated && <RemoveButton label="Blood pressure medicine" onClick={() => setBpTreated("")} />}
        <div className="mt-3 font-semibold text-sm">Diet screener</div>
        {MEPA_FIELDS.map((item) => (
          <label key={item.key} className="mt-2 block text-sm">
            <span className="field-label">{item.label}</span>
            <input
              type="number"
              min="0"
              step="1"
              value={mepa[item.key] ?? ""}
              onChange={(e) => setMepa((prev) => ({ ...prev, [item.key]: e.target.value }))}
              className="field-input"
            />
            {(mepa[item.key] ?? "") !== "" && (
              <RemoveButton label={item.label} onClick={() => setMepa((prev) => ({ ...prev, [item.key]: "" }))} />
            )}
          </label>
        ))}
      </fieldset>

      <button type="submit" disabled={busy} className="btn-primary mt-2">
        {busy ? "Saving..." : "Continue"}
      </button>
      {err && <div className="alert-error">{err}</div>}
    </form>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="text-xs text-ink-soft underline" aria-label={`Remove ${label}`}>
      Remove
    </button>
  );
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function Step4Upload({
  enc,
  authenticated,
  onDone,
}: {
  authenticated: boolean;
  onDone: () => void;
  enc: boolean;
}) {
  const [labStatus, setLabStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [autoFillStatus, setAutoFillStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [unreadableStatus, setUnreadableStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [wearableStatus, setWearableStatus] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState<"lab" | "wearable" | null>(null);

  // Biomarker accordion state
  const [bioValues, setBioValues] = useState<Record<string, string>>({});
  const [openCat, setOpenCat] = useState<Cat | null>("metabolic");
  const [dateCollected, setDateCollected] = useState<string>("");
  const [bioSource, setBioSource] = useState<"lab" | "wearable" | "self_reported">("self_reported");

  // Blood pressure (vitals, kept legacy flat shape)
  const [bpSystolic, setBpSystolic] = useState<string>("");
  const [weightLb, setWeightLb] = useState("");
  const [heightIn, setHeightIn] = useState("");
  const [bpDiastolic, setBpDiastolic] = useState<string>("");

  const [labsStatus, setLabsStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [savingLabs, setSavingLabs] = useState(false);

  if (!authenticated) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Sign in required</h1>
        <p className="mt-2 text-ink-soft">Please complete the email step to continue.</p>
      </div>
    );
  }

  async function upload(zone: "lab" | "wearable", file: File) {
    if (file.size > 10 * 1024 * 1024) {
      const msg = "File exceeds 10MB limit.";
      if (zone === "lab") setLabStatus({ ok: false, message: msg });
      else setWearableStatus({ ok: false, message: msg });
      return;
    }
    setBusy(zone);
    const fd = new FormData();
    fd.set("zone", zone);
    fd.set("file", file);
    try {
      const res = await postForm("/api/onboard/upload", fd);
      if (!res.ok) {
        const message = "Upload was rejected. Please confirm the file format.";
        if (zone === "lab") setLabStatus({ ok: false, message });
        else setWearableStatus({ ok: false, message });
      } else {
        const data = await res.json().catch(() => ({}));
        if (zone === "lab") {
          setLabStatus({ ok: true, message: "Lab file uploaded and encrypted." });
          // data is the parsed JSON from /api/onboard/upload. Shape includes ok,
          // id, file_type, uploaded_at, optional parsed_biomarkers, parsed_count,
          // extraction_mode, text_chars (when available).
          const parsedCount = typeof data.parsed_count === "number" ? data.parsed_count : 0;
          const serverMessage = typeof data.user_message === "string" ? data.user_message.trim() : "";
          const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
          if (isPdf && parsedCount === 0) {
            setUnreadableStatus({
              ok: false,
              message: serverMessage ||
                "We could not read values from this PDF automatically. It may be a scan or use non-standard encoding. To try again: open the PDF, tap Print, then Save as PDF, and re-upload. Or enter your values manually below.",
            });
          } else {
            setUnreadableStatus(null);
          }
          // Opportunistic auto-fill from parsed Quest/LabCorp PDF biomarkers.
          // The upload route may return parsed_biomarkers as a map of canonical
          // biomarker key to numeric value. We merge into bioValues without
          // overwriting anything the patient already typed.
          const parsed = (data && typeof data === "object")
            ? (data as { parsed_biomarkers?: unknown }).parsed_biomarkers
            : undefined;
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            const parsedMap = parsed as Record<string, unknown>;
            const validKeys = new Set(BIOMARKER_FORM_SPECS.map((s) => s.key));
            const catByKey = new Map<string, Cat>(
              BIOMARKER_FORM_SPECS.map((s) => [s.key, s.cat] as const),
            );
            setBioValues((prev) => {
              const next: Record<string, string> = { ...prev };
              let added = 0;
              const perCat: Record<Cat, number> = {
                metabolic: 0,
                cardiovascular: 0,
                organ: 0,
                blood: 0,
                hormonal: 0,
                longevity: 0,
                cognitive: 0,
              };
              for (const [k, v] of Object.entries(parsedMap)) {
                if (!validKeys.has(k)) continue;
                const existing = (prev[k] ?? "").trim();
                if (existing !== "") continue; // do not overwrite patient-typed values
                const num = typeof v === "number" ? v : Number(v);
                if (!Number.isFinite(num)) continue;
                next[k] = String(num);
                added += 1;
                const c = catByKey.get(k);
                if (c) perCat[c] += 1;
              }
              if (added > 0) {
                // Pick the category with the most filled values among those
                // affected by this auto-fill. Tally fills (parsed + already
                // typed) across all categories so the chosen tab reflects
                // the patient's overall best-filled section. Fallback to
                // "metabolic" on ties.
                const totalsByCat: Record<Cat, number> = {
                  metabolic: 0,
                  cardiovascular: 0,
                  organ: 0,
                  blood: 0,
                  hormonal: 0,
                  longevity: 0,
                  cognitive: 0,
                };
                for (const spec of BIOMARKER_FORM_SPECS) {
                  const raw = (next[spec.key] ?? "").trim();
                  if (raw === "") continue;
                  if (!Number.isFinite(Number(raw))) continue;
                  totalsByCat[spec.cat] += 1;
                }
                let bestCat: Cat = "metabolic";
                let bestCount = totalsByCat.metabolic;
                for (const cat of CAT_ORDER) {
                  if (totalsByCat[cat] > bestCount) {
                    bestCat = cat;
                    bestCount = totalsByCat[cat];
                  }
                }
                setOpenCat(bestCat);
                setAutoFillStatus({
                  ok: true,
                  message: `Auto-filled ${added} biomarker ${added === 1 ? "value" : "values"} from your lab PDF. Review and adjust before saving.`,
                });
              } else {
                setAutoFillStatus(null);
              }
              return next;
            });
          } else {
            setAutoFillStatus(null);
          }
        } else {
          const detail =
            typeof data?.metrics === "number" ? ` ${data.metrics} day(s) parsed.` : "";
          setWearableStatus({ ok: true, message: `Wearable export ingested.${detail}` });
        }
      }
    } catch {
      const message = "Network error during upload.";
      if (zone === "lab") setLabStatus({ ok: false, message });
      else setWearableStatus({ ok: false, message });
    } finally {
      setBusy(null);
    }
  }

  function setBio(key: string, value: string) {
    setBioValues((prev) => ({ ...prev, [key]: value }));
  }

  function toggleCat(cat: Cat) {
    setOpenCat((prev) => (prev === cat ? null : cat));
  }

  function filledCount(cat: Cat): number {
    return BIOMARKER_FORM_SPECS.filter((s) => s.cat === cat)
      .filter((s) => {
        const v = (bioValues[s.key] ?? "").trim();
        if (v === "") return false;
        return Number.isFinite(Number(v));
      }).length;
  }

  function totalCount(cat: Cat): number {
    return BIOMARKER_FORM_SPECS.filter((s) => s.cat === cat).length;
  }

  async function continueToDashboard() {
    // Build biomarkers payload
    const effectiveDate = dateCollected || todayIso();
    const biomarkers: Record<string, { value: number; date_collected: string; source: string }> = {};
    for (const spec of BIOMARKER_FORM_SPECS) {
      const raw = (bioValues[spec.key] ?? "").trim();
      if (raw === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n)) continue;
      biomarkers[spec.key] = {
        value: n,
        date_collected: effectiveDate,
        source: bioSource,
      };
    }

    // BP legacy flat shape
    const payload: Record<string, unknown> = { biomarkers };
    const sysTrim = bpSystolic.trim();
    const diaTrim = bpDiastolic.trim();
    if (sysTrim !== "") {
      const n = Number(sysTrim);
      if (Number.isFinite(n)) payload.bpSystolic = n;
    }
    if (diaTrim !== "") {
      const n = Number(diaTrim);
      if (Number.isFinite(n)) payload.bpDiastolic = n;
    }
    const weightTrim = weightLb.trim();
    const heightTrim = heightIn.trim();
    if (weightTrim !== "") {
      const n = Number(weightTrim);
      if (Number.isFinite(n)) payload.weight = n;
    }
    if (heightTrim !== "") {
      const n = Number(heightTrim);
      if (Number.isFinite(n)) payload.height = n;
    }

    const enteredCount =
      Object.keys(biomarkers).length +
      (payload.bpSystolic !== undefined ? 1 : 0) +
      (payload.bpDiastolic !== undefined ? 1 : 0) +
      (payload.weight !== undefined ? 1 : 0) +
      (payload.height !== undefined ? 1 : 0);

    if (enteredCount === 0) {
      onDone();
      return;
    }

    setSavingLabs(true);
    setLabsStatus(null);
    try {
      const res = await saveForm(enc, "/api/onboard/manual-labs", "manual_labs", payload);
      if (!res.ok) {
        setLabsStatus({
          ok: false,
          message: res.setup ? SETUP_MESSAGE : "Could not save lab values. Please review the numbers.",
        });
        setSavingLabs(false);
        return;
      }
      onDone();
    } catch {
      setLabsStatus({ ok: false, message: "Network error saving lab values." });
      setSavingLabs(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Upload your data (optional)</h1>
      <p className="text-ink-soft">
        Files are scanned, stripped of metadata, and encrypted on the application server before storage. The original file is not sent to the model provider.
        You can skip this step now and upload later from the dashboard.
      </p>

      <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 p-4">
        <div className="font-bold">Zone A: Lab results (optional)</div>
        <div className="mb-2 text-sm text-ink-soft">PDF, PNG, JPG, or HEIC. 10MB max.</div>
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.heic"
          disabled={busy === "lab"}
          className="block w-full text-sm text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-sov-gold file:px-3 file:py-2 file:text-sm file:font-semibold file:text-sov-bg hover:file:bg-sov-goldDark"
          onClick={() => setUnreadableStatus(null)}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload("lab", f);
          }}
        />
        {labStatus && (
          <div className={`mt-2 ${labStatus.ok ? "alert-success" : "alert-error"}`}>
            {labStatus.message}
          </div>
        )}
        {autoFillStatus && (
          <div className={`mt-2 ${autoFillStatus.ok ? "alert-success" : "alert-error"}`}>
            {autoFillStatus.message}
          </div>
        )}
        {unreadableStatus && (
          <div className="alert-warn mt-2" role="status">
            {unreadableStatus.message}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 p-4">
        <div className="mb-2 text-sm text-ink-soft">Zone B is optional. You can also do this later from the wearable tab.</div>
        <WearableUpload />
      </div>

      {/* Blood Pressure card (vitals, not a biomarker spec) */}
      <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
        <div className="font-bold">Blood Pressure</div>
        <div className="mb-3 text-sm text-ink-soft">
          Optional. Stored as a vital sign and applied to your latest reading.
        </div>
        <label className="field-label">Weight (pounds)</label>
        <input value={weightLb} onChange={(e) => setWeightLb(e.target.value)} type="number" min="50" max="700" className="field-input" />
        <label className="field-label mt-2">Height (inches)</label>
        <input value={heightIn} onChange={(e) => setHeightIn(e.target.value)} type="number" min="36" max="96" className="field-input" />
        <label className="field-label mt-2">Blood Pressure (mmHg)</label>
        <div className="flex items-center gap-2">
          <input
            aria-label="Systolic"
            type="number"
            inputMode="numeric"
            step="1"
            min="40"
            max="300"
            value={bpSystolic}
            onChange={(e) => setBpSystolic(e.target.value)}
            className="field-input"
            placeholder="Systolic"
          />
          <span className="font-mono text-ink-soft">/</span>
          <input
            aria-label="Diastolic"
            type="number"
            inputMode="numeric"
            step="1"
            min="20"
            max="200"
            value={bpDiastolic}
            onChange={(e) => setBpDiastolic(e.target.value)}
            className="field-input"
            placeholder="Diastolic"
          />
        </div>
      </div>

      {/* Biomarker accordion */}
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
          <div className="font-bold">Enter biomarkers manually (optional)</div>
          <div className="mb-3 text-sm text-ink-soft">
            Type any values you already know. Every field is optional. Values are encrypted before storage.
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="bio-date">Date collected</label>
              <input
                id="bio-date"
                type="date"
                value={dateCollected}
                onChange={(e) => setDateCollected(e.target.value)}
                className="field-input"
              />
              <p className="mt-1 text-xs text-ink-soft">Applied to all biomarkers entered today.</p>
            </div>
            <div>
              <label className="field-label" htmlFor="bio-source">Source</label>
              <select
                id="bio-source"
                value={bioSource}
                onChange={(e) => setBioSource(e.target.value as "lab" | "wearable" | "self_reported")}
                className="field-input"
              >
                <option value="lab">Lab</option>
                <option value="wearable">Wearable</option>
                <option value="self_reported">Self-reported</option>
              </select>
              <p className="mt-1 text-xs text-ink-soft">Where these values came from.</p>
            </div>
          </div>
        </div>

        {CAT_ORDER.map((cat) => {
          const isOpen = openCat === cat;
          const filled = filledCount(cat);
          const total = totalCount(cat);
          const specs = BIOMARKER_FORM_SPECS.filter((s) => s.cat === cat);
          return (
            <div key={cat} className="flex flex-col">
              <button
                type="button"
                onClick={() => toggleCat(cat)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-300 bg-slate-50 p-3 text-left hover:bg-slate-100"
                aria-expanded={isOpen}
              >
                <span className="font-semibold text-ink">{CAT_TITLES[cat]}</span>
                <span className="flex items-center gap-3 text-xs text-ink-soft">
                  <span className="font-mono">{filled} / {total} entered</span>
                  <span aria-hidden className="text-ink-mute">{isOpen ? "▲" : "▼"}</span>
                </span>
              </button>
              {isOpen && (
                <div className="rounded-b-xl border border-t-0 border-slate-300 bg-white p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {specs.map((spec) => {
                      const inputId = `bio-${spec.key}`;
                      return (
                        <div key={spec.key}>
                          <label className="field-label" htmlFor={inputId}>{spec.label}</label>
                          <div className="flex items-center gap-2">
                            <input
                              id={inputId}
                              type="number"
                              inputMode="decimal"
                              step={spec.step}
                              value={bioValues[spec.key] ?? ""}
                              onChange={(e) => setBio(spec.key, e.target.value)}
                              className="field-input"
                              placeholder={spec.placeholder}
                            />
                            {spec.unit && (
                              <span className="text-xs text-ink-soft whitespace-nowrap">{spec.unit}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {labsStatus && (
          <div className={`${labsStatus.ok ? "alert-success" : "alert-error"}`}>
            {labsStatus.message}
          </div>
        )}
      </div>

      <details className="mt-1 rounded-xl border border-slate-200 bg-white p-3 open:p-4">
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          Supported devices and how to export
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
          {DEVICES.map((d) => (
            <li key={d.name}>
              <strong>{d.name}:</strong> {d.summary}
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <a href="/connect-device" className="text-sov-link">
            Full export instructions
          </a>
        </div>
      </details>

      <button
        type="button"
        onClick={continueToDashboard}
        disabled={busy !== null || savingLabs}
        className="btn-primary mt-2"
      >
        {busy ? "Uploading..." : savingLabs ? "Saving labs..." : "Continue to dashboard"}
      </button>
    </div>
  );
}
