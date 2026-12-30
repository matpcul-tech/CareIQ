-- Indexes for asking the access log about one patient or one staff member.
--
-- The log itself needs no change: who, which clinic, and which patients are in
-- audit_log.metadata. These only make docs/ACCESS-LOG.md lookups fast once the
-- table is large. The table stays append-only.
--
-- Idempotent. NOT APPLIED. Needs owner approval before running against the
-- shared CareIQ database. The app does not depend on it.

create index if not exists audit_log_patients_idx
  on public.audit_log using gin ((metadata -> 'clinic_patient_ids') jsonb_path_ops);
create index if not exists audit_log_clinic_patient_idx
  on public.audit_log ((metadata ->> 'clinic_patient_id'), ts desc);
create index if not exists audit_log_actor_idx
  on public.audit_log ((metadata ->> 'actor_id'), ts desc);
