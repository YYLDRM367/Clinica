-- ─────────────────────────────────────────────────────────────────────────────
--  Clinica — patients table + 10 fictional Turkish patients.
--
--  Run this once in the Supabase SQL Editor:
--  https://supabase.com/dashboard/project/crtdyprsgynojencfaee/sql/new
--
--  ⚠️ All rows below are FICTIONAL — invented for demo purposes. Names, phone
--  numbers, emails and ID-like fields do not correspond to real people.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists "pgcrypto";

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  mrn text unique not null,
  full_name text not null,
  birth_date date not null,
  sex text not null check (sex in ('kadin', 'erkek')),
  phone text,
  email text,
  city text,
  status text not null default 'active' check (status in ('active', 'new', 'inactive', 'overdue')),
  conditions text[] not null default '{}',
  allergies text[] not null default '{}',
  vitals jsonb not null default '{}',
  last_visit timestamptz,
  next_appt timestamptz,
  created_at timestamptz not null default now()
);

alter table patients enable row level security;

drop policy if exists "Authenticated users manage patients" on patients;
create policy "Authenticated users manage patients"
  on patients for all
  to authenticated
  using (true)
  with check (true);

-- ── Seed: 10 fictional Turkish patients ────────────────────────────────────
insert into patients
  (mrn, full_name, birth_date, sex, phone, email, city, status, conditions, allergies, vitals, last_visit, next_appt)
values
  ('MRN-1001', 'Ahmet Yılmaz',   '1968-03-11', 'erkek', '+90 532 111 2201', 'ahmet.yilmaz@example.com',   'İstanbul',  'active',   array['Hipertansiyon', 'Tip 2 Diyabet'], array['Penisilin'], '{"bp":"138/86","hr":"74","bmi":"27.4","temp":"36.7°C"}', now() - interval '20 days', now() + interval '10 days'),
  ('MRN-1002', 'Ayşe Kaya',      '1985-07-22', 'kadin', '+90 533 222 3302', 'ayse.kaya@example.com',      'Ankara',    'active',   array['Astım'],                          array[]::text[],    '{"bp":"118/76","hr":"70","bmi":"23.1","temp":"36.5°C"}', now() - interval '35 days', now() + interval '60 days'),
  ('MRN-1003', 'Mehmet Demir',   '1997-01-05', 'erkek', '+90 534 333 4403', 'mehmet.demir@example.com',   'İzmir',     'new',      array[]::text[],                         array['Lateks'],    '{"bp":"120/78","hr":"68","bmi":"22.0","temp":"36.6°C"}', now() - interval '2 days',  null),
  ('MRN-1004', 'Fatma Şahin',    '1973-11-30', 'kadin', '+90 535 444 5504', 'fatma.sahin@example.com',    'Bursa',     'active',   array['Yüksek kolesterol'],              array[]::text[],    '{"bp":"128/82","hr":"72","bmi":"26.3","temp":"36.4°C"}', now() - interval '14 days', now() + interval '5 days'),
  ('MRN-1005', 'Mustafa Çelik',  '1990-05-18', 'erkek', '+90 536 555 6605', 'mustafa.celik@example.com',  'Antalya',   'active',   array['Migren'],                         array['Sülfa'],     '{"bp":"115/70","hr":"66","bmi":"21.5","temp":"36.6°C"}', now() - interval '60 days', now() + interval '3 days'),
  ('MRN-1006', 'Elif Yıldız',    '2016-09-02', 'kadin', '+90 537 666 7706', 'yildiz.aile@example.com',    'Adana',     'active',   array[]::text[],                         array[]::text[],    '{"bp":"100/64","hr":"88","bmi":"16.2","temp":"36.8°C"}', now() - interval '10 days', now() + interval '1 days'),
  ('MRN-1007', 'Hüseyin Aydın',  '1979-12-25', 'erkek', '+90 538 777 8807', 'huseyin.aydin@example.com',  'Konya',     'overdue',  array['Guatr'],                          array[]::text[],    '{"bp":"132/84","hr":"76","bmi":"25.7","temp":"36.5°C"}', now() - interval '190 days', null),
  ('MRN-1008', 'Zeynep Arslan',  '1994-04-14', 'kadin', '+90 539 888 9908', 'zeynep.arslan@example.com',  'Gaziantep', 'active',   array['Reflü'],                          array[]::text[],    '{"bp":"110/70","hr":"64","bmi":"20.9","temp":"36.5°C"}', now() - interval '7 days',  now() + interval '30 days'),
  ('MRN-1009', 'İbrahim Doğan',  '1955-08-09', 'erkek', '+90 530 999 0009', 'ibrahim.dogan@example.com',  'Kayseri',   'inactive', array['Hipertansiyon', 'Koroner arter hastalığı'], array[]::text[], '{"bp":"142/90","hr":"80","bmi":"28.6","temp":"36.7°C"}', now() - interval '260 days', null),
  ('MRN-1010', 'Emine Kılıç',    '2002-02-27', 'kadin', '+90 531 000 1110', 'emine.kilic@example.com',    'Mersin',    'new',      array[]::text[],                         array[]::text[],    '{"bp":"112/72","hr":"70","bmi":"21.0","temp":"36.6°C"}', now() - interval '1 days',  now() + interval '14 days')
on conflict (mrn) do nothing;
