-- Crystal People (Lite) — access control
--
-- Every request from the browser runs as the signed-in Supabase Auth user, so
-- these policies are the real permission boundary (the UI only mirrors them):
--   • managers read every employee and review, and create/update/delete reviews
--   • employees read only their own employee row, reviews and AI insight
--   • anonymous visitors read nothing
--   • ai_insights is written only by the server with the service-role key

-- Helpers run as the table owner so policies can look up the caller's role
-- without recursing into the profiles policy.
create function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'manager'
  );
$$;

create function public.current_employee_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select employee_id from public.profiles where id = (select auth.uid());
$$;

revoke all on function public.is_manager() from public, anon;
revoke all on function public.current_employee_id() from public, anon;
grant execute on function public.is_manager() to authenticated;
grant execute on function public.current_employee_id() to authenticated;

alter table public.employees   enable row level security;
alter table public.profiles    enable row level security;
alter table public.reviews     enable row level security;
alter table public.ai_insights enable row level security;

-- Explicit grants (do not rely on project defaults); RLS narrows them per row.
revoke all on public.employees, public.profiles, public.reviews, public.ai_insights from anon;
grant select on public.employees, public.profiles, public.ai_insights to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant all on public.employees, public.profiles, public.reviews, public.ai_insights to service_role;

-- profiles ------------------------------------------------------------------
create policy "profiles: users read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- employees -----------------------------------------------------------------
create policy "employees: managers read all"
  on public.employees for select to authenticated
  using ((select public.is_manager()));

create policy "employees: employees read their own row"
  on public.employees for select to authenticated
  using (id = (select public.current_employee_id()));

-- reviews -------------------------------------------------------------------
create policy "reviews: managers read all"
  on public.reviews for select to authenticated
  using ((select public.is_manager()));

create policy "reviews: employees read their own"
  on public.reviews for select to authenticated
  using (employee_id = (select public.current_employee_id()));

create policy "reviews: managers create"
  on public.reviews for insert to authenticated
  with check ((select public.is_manager()));

create policy "reviews: managers update"
  on public.reviews for update to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

create policy "reviews: managers delete"
  on public.reviews for delete to authenticated
  using ((select public.is_manager()));

-- ai_insights ---------------------------------------------------------------
create policy "ai_insights: managers read all, employees read their own"
  on public.ai_insights for select to authenticated
  using ((select public.is_manager()) or employee_id = (select public.current_employee_id()));
