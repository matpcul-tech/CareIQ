-- Local throwaway schema for the CareIQ and CareCircle daily simulation.
-- Fictional patients only. Never apply this to a live Neon database.

create extension if not exists pgcrypto;

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key,
  aud text,
  role text,
  email text unique,
  encrypted_password text,
  email_confirmed_at timestamptz,
  confirmed_at timestamptz,
  last_sign_in_at timestamptz,
  raw_app_meta_data jsonb,
  raw_user_meta_data jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz,
  recovery_token text,
  recovery_sent_at timestamptz
);

create table if not exists public.care_circle (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null,
  member_email text not null,
  member_name text not null,
  relationship text not null,
  alert_level text not null check (alert_level in ('critical', 'informational')),
  created_at timestamptz not null default now(),
  member_user_id uuid,
  member_phone text,
  care_role text not null default 'caregiver',
  sms_opt_in boolean not null default false,
  email_opt_in boolean not null default false,
  sms_stopped_at timestamptz
);

alter table public.care_circle add column if not exists sms_opt_in boolean not null default false;
alter table public.care_circle add column if not exists email_opt_in boolean not null default false;
alter table public.care_circle add column if not exists sms_stopped_at timestamptz;

create unique index if not exists care_circle_patient_member_uidx
  on public.care_circle (patient_id, member_user_id);

create table if not exists public.care_circle_alerts (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null,
  metric text not null,
  severity text not null check (severity in ('critical', 'informational')),
  recommendation text not null,
  fired_at timestamptz not null default now(),
  delivery_count int not null default 0,
  delivery_summary jsonb
);

create table if not exists public.care_circle_alert_sends (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null,
  patient_id uuid not null,
  channel text not null,
  status text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.phi_access_log (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null,
  actor_user_id uuid,
  actor_role text,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  detail jsonb not null default '{}'::jsonb,
  source text not null default 'api',
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count integer not null default 0
);

create or replace function public.rate_limit_hit(
  p_key text,
  p_max integer,
  p_window_seconds integer
) returns boolean
language plpgsql
as $$
declare
  v_now timestamptz := now();
  v_count integer;
begin
  insert into public.rate_limits as rl (key, window_start, count)
    values (p_key, v_now, 1)
  on conflict (key) do update
    set
      count = case
        when rl.window_start < v_now - make_interval(secs => p_window_seconds)
          then 1
          else rl.count + 1
        end,
      window_start = case
        when rl.window_start < v_now - make_interval(secs => p_window_seconds)
          then v_now
          else rl.window_start
        end
  returning rl.count into v_count;
  return v_count <= p_max;
end;
$$;

create table if not exists public.sim_meta (
  key text primary key,
  value jsonb not null
);

create table if not exists public.sim_day (
  day date primary key,
  report_json jsonb not null,
  report_md text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sim_reading (
  id bigserial primary key,
  day date not null,
  family_id text not null,
  clinic_id text not null,
  payload jsonb not null
);

create table if not exists public.patients (
  id uuid primary key,
  email_hash text not null unique,
  profile_encrypted text,
  created_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'wearable_data' and column_name = 'family_id'
  ) then
    drop table public.wearable_data;
  end if;
end $$;

create table if not exists public.wearable_data (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  data_encrypted text not null,
  device_type text not null check (device_type in
    ('fitbit','apple_watch','garmin','samsung','google_fit','generic')),
  uploaded_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id bigserial primary key,
  session_id text not null,
  action text not null,
  data_type text not null,
  success boolean not null,
  metadata jsonb,
  ts timestamptz not null default now()
);

create table if not exists public.sim_wearable_day (
  family_id text not null,
  day date not null,
  wearable_id uuid,
  missed boolean not null default false,
  stored_device_type text,
  primary key (family_id, day)
);
