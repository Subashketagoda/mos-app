-- Mosphere Staff Desk — Supabase Postgres Schema + RLS + Realtime
-- Paste this into Supabase Dashboard -> SQL Editor -> Run

-- 1. Salon Settings (single-row config)
create table if not exists public.salon_settings (
  id text primary key default 'default',
  salon_name text not null default 'Mosphere',
  currency_symbol text not null default 'Rs. ',
  open_time text not null default '08:30',
  close_time text not null default '20:00',
  slot_step_minutes integer not null default 15,
  active_staff_desk_name text not null default 'Front Desk',
  updated_at timestamptz not null default now()
);

-- 2. Staff Members
create table if not exists public.staff (
  id text primary key,
  name text not null,
  role text not null,
  specialty text not null default '',
  color text not null default '#1F4E46',
  shift_start text not null default '09:00',
  shift_end text not null default '18:30',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Services
create table if not exists public.services (
  id text primary key,
  name text not null,
  category text not null,
  duration_minutes integer not null default 60,
  price numeric not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Clients
create table if not exists public.clients (
  id text primary key,
  name text not null,
  phone text not null default '',
  email text,
  preferred_staff_id text references public.staff(id) on delete set null,
  notes text not null default '',
  vip boolean not null default false,
  created_at text not null
);

-- 5. Appointments
create table if not exists public.appointments (
  id text primary key,
  client_id text not null references public.clients(id) on delete cascade,
  staff_id text not null references public.staff(id) on delete restrict,
  service_ids text[] not null default '{}',
  date text not null,
  start_time text not null,
  duration_minutes integer not null default 60,
  price numeric not null default 0,
  status text not null default 'confirmed',
  source text not null default 'phone',
  notes text not null default '',
  created_at text not null,
  updated_at text not null
);

-- 6. User Access Roles (admin vs staff view-only)
create table if not exists public.user_roles (
  email text primary key,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create index if not exists idx_appointments_date on public.appointments(date);
create index if not exists idx_appointments_staff_date on public.appointments(staff_id, date);

-- 7. Row Level Security:
--    * Staff (name-only viewer) can READ bookings/staff/services/clients/settings.
--    * ONLY authenticated Admin can INSERT / UPDATE / DELETE.
alter table public.salon_settings enable row level security;
alter table public.staff enable row level security;
alter table public.services enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;
alter table public.user_roles enable row level security;

-- salon_settings
drop policy if exists "Staff full access salon_settings" on public.salon_settings;
drop policy if exists "Public read salon_settings" on public.salon_settings;
drop policy if exists "Admin write salon_settings" on public.salon_settings;
create policy "Public read salon_settings"
  on public.salon_settings for select
  using (true);
create policy "Admin write salon_settings"
  on public.salon_settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- staff (Staff can auto-register by name on login; Admin can edit/delete)
drop policy if exists "Staff full access staff" on public.staff;
drop policy if exists "Public read staff" on public.staff;
drop policy if exists "Staff self register" on public.staff;
drop policy if exists "Admin write staff" on public.staff;
drop policy if exists "Admin update staff" on public.staff;
drop policy if exists "Admin delete staff" on public.staff;
create policy "Public read staff"
  on public.staff for select
  using (true);
create policy "Staff self register"
  on public.staff for insert
  with check (true);
create policy "Admin update staff"
  on public.staff for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
create policy "Admin delete staff"
  on public.staff for delete
  using (auth.role() = 'authenticated');

-- services
drop policy if exists "Staff full access services" on public.services;
drop policy if exists "Public read services" on public.services;
drop policy if exists "Admin write services" on public.services;
create policy "Public read services"
  on public.services for select
  using (true);
create policy "Admin write services"
  on public.services for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- clients
drop policy if exists "Staff full access clients" on public.clients;
drop policy if exists "Public read clients" on public.clients;
drop policy if exists "Admin write clients" on public.clients;
create policy "Public read clients"
  on public.clients for select
  using (true);
create policy "Admin write clients"
  on public.clients for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- appointments
drop policy if exists "Staff full access appointments" on public.appointments;
drop policy if exists "Public read appointments" on public.appointments;
drop policy if exists "Admin write appointments" on public.appointments;
create policy "Public read appointments"
  on public.appointments for select
  using (true);
create policy "Admin write appointments"
  on public.appointments for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- user_roles (authenticated only)
drop policy if exists "Staff full access user_roles" on public.user_roles;
create policy "Staff full access user_roles"
  on public.user_roles for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- 8. Enable Realtime sync across all staff phones & PCs (idempotent)
do $$
declare
  tbl text;
begin
  foreach tbl in array array['salon_settings', 'staff', 'services', 'clients', 'appointments', 'user_roles']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- 9. Remove initial demo rows if present
delete from public.appointments where id in ('ap-1','ap-2','ap-3','ap-4','ap-5','ap-6','ap-7') or staff_id in ('st-1','st-2','st-3','st-4');
delete from public.clients where id in ('cl-1','cl-2','cl-3','cl-4','cl-5','cl-6');
delete from public.staff where id in ('st-1','st-2','st-3','st-4');
delete from public.services where id in ('sv-1','sv-2','sv-3','sv-4','sv-5','sv-6','sv-7','sv-8');
