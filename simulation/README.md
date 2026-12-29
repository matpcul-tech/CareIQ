# Daily demo simulation

SIMULATION ONLY. All clinics, families, and readings are fictional.

This folder runs one simulated day for 2 fictional clinics and 20 fictional families through the real CareIQ clinic handler, UDS care gap panel, follow-up list, and the real CareCircle alert routes. It writes a markdown report and a JSON report, including catches, misses, false alarms, cited sources, and an App issues section.

It is not clinical validation.

## Isolation

- Uses local Postgres only. `SIM_DATABASE_URL` must be localhost.
- Does not write to live Neon or live Vercel.
- Leaves `CAREIQ_AI_ENABLED` unset so model calls stay off.
- Leaves email and SMS providers unconfigured.
- Blocks outbound calls to production hosts.

## One command

Start local Postgres, then:

```bash
npm run sim:day
```

Default database URL:

```bash
SIM_DATABASE_URL=postgres://sim:sim@127.0.0.1:5432/careiq_sim
```

The first run seeds about 30 days, then writes today's report. Later runs continue from the stored state and add one new day.

Reports land in `simulation/reports/latest.md` and `simulation/reports/latest.json`.

## Tests

```bash
npm run sim:test
```

## Daily schedule

The workflow `.github/workflows/daily-simulation.yml` runs at 12:00 UTC. It stays off until that file is on the default branch and Actions schedules are allowed for the repository. The workflow restores `simulation/state/careiq_sim.sql`, runs one day, and commits the new dump and latest report.

No new paid service is required.
