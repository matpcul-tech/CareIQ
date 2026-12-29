# Daily demo simulation

SIMULATION ONLY. All clinics, families, and readings are fictional.

This folder runs one simulated day for 2 fictional clinics and 20 fictional families through the real CareIQ clinic handler, UDS care gap panel, follow-up list, and the real CareCircle alert routes. Each family also has a named fake wearable or home device. The daily export is a simplified file in a format CareIQ's importer accepts. It is parsed by that importer and stored in production-shaped wearable_data with the same encrypted summary the upload route writes. Family alerts are scored from GET /api/circle/alerts, which is the path the family page reads. It writes a markdown report and a JSON report, including catches, misses, false alarms, cited sources, a wearables section, app issues, and simulation probe notes.

It is not clinical validation.

## Isolation

- Uses local Postgres only. `SIM_DATABASE_URL` must be localhost.
- Does not write to live Neon or live Vercel.
- Leaves `CAREIQ_AI_ENABLED` unset so model calls stay off.
- Leaves email and SMS providers unconfigured.
- Leaves CAREIQ_CIRCLE_ALERT_SENDING unset so family alert delivery stays in dry run.
- Blocks outbound calls to production hosts and device vendors.
- Uses a throwaway simulation-only encryption key for wearable summaries.

## One command

Start local Postgres, then:

```bash
npm run sim:day
```

Default database URL:

```bash
SIM_DATABASE_URL=postgres://sim:sim@127.0.0.1:5432/careiq_sim
```

The first run seeds about 30 days, then writes today's report. Later runs continue from the local database and add one new day. History older than 45 days is deleted so the store stays bounded.

Reports land in `simulation/reports/latest.md` and `simulation/reports/latest.json`. Those files stay local. The committed sample is `simulation/reports/sample.md`.

## Tests

```bash
npm run sim:test
```

CI also runs one short simulated day with `SIM_SEED_DAYS=1`.

## Daily schedule

The workflow `.github/workflows/daily-simulation.yml` runs at 12:00 UTC. It stays off until that file is on the default branch and Actions schedules are allowed for the repository.

The workflow restores state from the orphan branch `simulation-state`, runs one day, and force-updates that orphan branch with a fresh dump, the latest report, and a `vercel.json` that disables deployments for that branch. It does not commit state to `main`. If `simulation-state` exists and restore fails, the job fails instead of reseeding.

No new paid service is required.
