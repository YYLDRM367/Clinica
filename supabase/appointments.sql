-- ─────────────────────────────────────────────────────────────────────────────
--  Clinica — appointments table (backs the "New appointment" buttons).
--
--  Run this once in the Supabase SQL Editor, after schema.sql:
--  https://supabase.com/dashboard/project/crtdyprsgynojencfaee/sql/new
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  appt_at timestamptz not null,
  duration_min int not null default 30,
  type text not null check (type in ('checkup', 'follow-up', 'new-patient', 'telehealth', 'procedure', 'vaccine')),
  status text not null default 'booked' check (status in ('booked', 'checked-in', 'in-room', 'done', 'no-show')),
  provider text not null default 'Dr. Reyes',
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists appointments_appt_at_idx on appointments (appt_at);

alter table appointments enable row level security;

drop policy if exists "Authenticated users manage appointments" on appointments;
create policy "Authenticated users manage appointments"
  on appointments for all
  to authenticated
  using (true)
  with check (true);
