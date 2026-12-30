# The access log

Every time patient data is opened or changed in CareIQ, one row goes into `public.audit_log`. The database refuses to edit or delete rows.

## What a row holds

| Field | Meaning |
| --- | --- |
| `ts` | When |
| `action`, `metadata.view` | What was opened or changed, for example `clinic.record.viewed` and `worklist` |
| `metadata.actor_kind`, `actor_id` | Who: `staff`, `circle`, `patient`, `family`, `system`, or `anonymous`, and their row id |
| `metadata.clinic_id` | The staff member's clinic |
| `metadata.clinic_patient_id` | The patient, for a screen about one patient |
| `metadata.clinic_patient_ids` | Every patient on a list the person opened (up to 500) |
| `metadata.whole_clinic` | True when the list was longer than that, so it counts as every patient |
| `metadata.patient_id` | The patient's own account id, for their own screens and family views |
| `success` | False when the person was refused |

Ids and counts only. No names, readings, notes, phone numbers, or chart numbers.

Who it was comes from the signed session cookie, not from anything the browser says.

## When a row cannot be stored

The write is tried twice. If both fail, the same row goes to the server log (search for `[audit] not stored`), and:

- **Staff views** are not shown. The screen says to try again.
- **The clinic alert queue** still opens. A critical reading must reach the clinic.
- **A patient's own screens** still open.
- **Saved changes**, such as a home reading, are kept.

## Who opened this patient's record?

Replace the clinic id and chart number.

```sql
with p as (
  select id, patient_id, clinic_id from public.clinic_patients
  where clinic_id = 'CLINIC-ID' and external_id = 'CHART-NUMBER'
)
select a.ts, a.action, a.metadata ->> 'view' as screen, a.success,
       a.metadata ->> 'actor_kind' as who, coalesce(s.display_name, a.metadata ->> 'actor_id') as name
from public.audit_log a
join p on a.metadata -> 'clinic_patient_ids' @> to_jsonb(p.id::text)
   or a.metadata ->> 'clinic_patient_id' = p.id::text
   or a.metadata ->> 'patient_id' = p.patient_id::text
   or (a.metadata ->> 'whole_clinic' = 'true' and a.metadata ->> 'clinic_id' = p.clinic_id::text)
left join public.clinic_staff s on s.id::text = a.metadata ->> 'actor_id'
order by a.ts desc;
```

Rows from before this change have no ids in them, so the answer is complete only from the day it shipped.

## Adding a screen

`test/access-log.test.ts` reads every route and page. One that reaches stored data and does not log fails the build. Use `patientViewed` or `patientChanged` for a patient's own screen and `clinicAccess(actor)` for staff, from `src/lib/access-log.ts`.
