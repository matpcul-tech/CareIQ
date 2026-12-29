-- Family alert phone delivery for public.care_circle and public.care_circle_alerts.
--
-- CareIQ writes in-app alerts, then records SMS and optional email delivery
-- on the same alert row. Sending stays off until CAREIQ_CIRCLE_ALERT_SENDING
-- is set to on. Members must opt in. Viewers stay excluded. STOP is stored
-- as sms_stopped_at. The send ledger holds member ids and outcomes only.
-- Phone numbers and health details are not stored in the ledger.
--
-- Idempotent. NOT APPLIED. Needs owner approval before running against
-- the shared CareIQ database.

alter table public.care_circle
  add column if not exists care_role text not null default 'caregiver';

alter table public.care_circle
  add column if not exists sms_opt_in boolean not null default false;

alter table public.care_circle
  add column if not exists email_opt_in boolean not null default false;

alter table public.care_circle
  add column if not exists sms_stopped_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_circle_care_role_check'
      and conrelid = 'public.care_circle'::regclass
  ) then
    alter table public.care_circle
      add constraint care_circle_care_role_check
      check (care_role in ('admin', 'caregiver', 'viewer'));
  end if;
end $$;

create table if not exists public.care_circle_alert_sends (
  id          uuid        primary key default gen_random_uuid(),
  member_id   uuid        not null,
  patient_id  uuid        not null,
  channel     text        not null check (channel in ('sms', 'email')),
  status      text        not null,
  created_at  timestamptz not null default now()
);

create index if not exists care_circle_alert_sends_member_idx
  on public.care_circle_alert_sends (member_id, channel, created_at desc);

alter table public.care_circle_alert_sends enable row level security;
alter table public.care_circle_alert_sends force row level security;

revoke all on public.care_circle_alert_sends from anon, authenticated;

notify pgrst, 'reload schema';
