-- Salone PriceWatch, Phase 2: citizen profiles, preferences and trusted role assignment.
-- Review and test on a development project before applying to production.

-- Roles ---------------------------------------------------------------------------------------
-- Kept apart from profiles so no citizen-editable row ever holds a role. Clients may read their
-- own role and have no write privilege. A later migration extends the check for government roles.
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'citizen' check (role in ('citizen')),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

create policy "Citizens read their own role"
  on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);

-- Profiles ------------------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  phone text check (phone ~ '^\+?[0-9]{7,15}$'),
  district_code text check (char_length(district_code) <= 50),
  locality text check (char_length(locality) <= 100),
  language text not null default 'en' check (language in ('en')),
  commodity_ids text[] not null default '{}' check (cardinality(commodity_ids) <= 200),
  notify_official boolean not null default false,
  notify_price_updates boolean not null default false,
  notify_price_movements boolean not null default false,
  notify_district boolean not null default false,
  terms_accepted_at timestamptz,
  setup_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- No insert or delete: rows are created by the trigger and removed with the account.
grant update (
  full_name, phone, district_code, locality, language, commodity_ids,
  notify_official, notify_price_updates, notify_price_movements, notify_district,
  setup_completed_at
) on public.profiles to authenticated;

create policy "Citizens read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Citizens update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- New accounts --------------------------------------------------------------------------------
-- The role is a constant here. Nothing in raw_user_meta_data (client-controlled) can change it,
-- and malformed metadata is discarded so that it cannot block registration.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta_phone text := new.raw_user_meta_data ->> 'phone';
begin
  insert into public.user_roles (user_id, role) values (new.id, 'citizen');

  insert into public.profiles (id, full_name, phone, terms_accepted_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100),
    case when meta_phone ~ '^\+?[0-9]{7,15}$' then meta_phone end,
    case when new.raw_user_meta_data ->> 'terms_accepted' = 'true' then now() end
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that already existed before this migration.
insert into public.user_roles (user_id) select id from auth.users on conflict do nothing;
insert into public.profiles (id) select id from auth.users on conflict do nothing;
