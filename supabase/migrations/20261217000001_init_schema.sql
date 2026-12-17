-- Crystal People (Lite) — core schema
-- One manager reviews a team of employees once per month on three 1–5 dimensions.

create type public.app_role as enum ('manager', 'employee');

-- ---------------------------------------------------------------------------
-- employees: the people being reviewed
-- ---------------------------------------------------------------------------
create table public.employees (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(btrim(name)) between 1 and 120),
  email        text not null unique check (email = lower(email)),
  designation  text not null check (char_length(btrim(designation)) between 1 and 120),
  department   text not null check (char_length(btrim(department)) between 1 and 80),
  joined_on    date not null default current_date,
  created_at   timestamptz not null default now()
);

create index employees_department_idx on public.employees (department);

-- ---------------------------------------------------------------------------
-- profiles: maps a Supabase Auth user to an application role
-- (managers have no employee row; every employee login maps to exactly one employee)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null,
  title        text,
  role         public.app_role not null,
  employee_id  uuid unique references public.employees (id) on delete cascade,
  created_at   timestamptz not null default now(),
  constraint profiles_role_matches_employee
    check ((role = 'employee') = (employee_id is not null))
);

-- ---------------------------------------------------------------------------
-- reviews: one row per employee per month
-- ---------------------------------------------------------------------------
create table public.reviews (
  id               uuid primary key default gen_random_uuid(),
  employee_id      uuid not null references public.employees (id) on delete cascade,
  review_month     date not null check (extract(day from review_month) = 1),
  output_quality   smallint not null check (output_quality between 1 and 5),
  attendance       smallint not null check (attendance between 1 and 5),
  teamwork         smallint not null check (teamwork between 1 and 5),
  overall_score    numeric(3, 2) generated always as
                   (round((output_quality + attendance + teamwork) / 3.0, 2)) stored,
  manager_comment  text not null
                   check (char_length(btrim(manager_comment)) between 20 and 2000),
  reviewed_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint reviews_one_per_employee_month unique (employee_id, review_month)
);

-- The unique constraint already indexes (employee_id, review_month) for per-employee history.
create index reviews_review_month_idx on public.reviews (review_month);

-- Keep audit columns honest and block reviews for months that have not started yet.
create function public.reviews_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.review_month > date_trunc('month', now())::date then
    raise exception 'Cannot review a future month (%)', to_char(new.review_month, 'Mon YYYY')
      using errcode = '22023';
  end if;

  if tg_op = 'UPDATE' then
    new.created_at  := old.created_at;
    new.reviewed_by := old.reviewed_by;
    new.updated_at  := now();
  end if;

  return new;
end;
$$;

create trigger reviews_before_write
  before insert or update on public.reviews
  for each row execute function public.reviews_before_write();

-- ---------------------------------------------------------------------------
-- ai_insights: cache of the latest AI analysis per employee.
-- data_signature is a hash of the reviews the insight was generated from, so a
-- stale insight is detected as soon as a review is added, edited or deleted.
-- Written only by the server (service role); readable under RLS.
-- ---------------------------------------------------------------------------
create table public.ai_insights (
  employee_id     uuid primary key references public.employees (id) on delete cascade,
  data_signature  text not null,
  review_count    integer not null check (review_count >= 0),
  insight         jsonb not null,
  model           text not null,
  generated_at    timestamptz not null default now()
);
