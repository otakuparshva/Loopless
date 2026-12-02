-- Phase 2: identity, personal tenants, memberships and platform roles (decision D-049).
--
-- Every new auth user gets exactly one personal tenant, an owner membership and a profile,
-- created by a trigger so the client can never choose its own tenant or role.
-- Platform roles (admin, developer) are granted only by a trusted server process.

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default 'personal' check (kind in ('personal')),
  created_at timestamptz not null default now()
);

create table public.memberships (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  default_tenant_id uuid not null references public.tenants (id),
  theme text not null default 'dark' check (theme in ('dark', 'ashes')),
  memory_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('admin', 'developer')),
  granted_by uuid references auth.users (id),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Helper functions. SECURITY DEFINER with an empty search_path so policies can call them
-- without recursive RLS evaluation and without search-path hijacking.
create or replace function public.is_tenant_member(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.tenant_id = p_tenant_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_platform_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_roles r
    where r.user_id = (select auth.uid()) and r.role = p_role
  );
$$;

-- Supabase grants EXECUTE on new public functions to anon and authenticated by default,
-- so revoke from those roles explicitly as well as from PUBLIC.
revoke all on function public.is_tenant_member(uuid) from public, anon, authenticated;
revoke all on function public.has_platform_role(text) from public, anon, authenticated;
grant execute on function public.is_tenant_member(uuid) to authenticated, service_role;
grant execute on function public.has_platform_role(text) to authenticated, service_role;

-- Personal tenant provisioning.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
begin
  insert into public.tenants (name, kind)
  values ('Personal workspace', 'personal')
  returning id into v_tenant_id;

  insert into public.memberships (tenant_id, user_id, role)
  values (v_tenant_id, new.id, 'owner');

  insert into public.profiles (user_id, default_tenant_id)
  values (new.id, v_tenant_id);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row-level security. Writes to tenants, memberships and platform_roles are server-only.
alter table public.tenants enable row level security;
alter table public.memberships enable row level security;
alter table public.profiles enable row level security;
alter table public.platform_roles enable row level security;

revoke all on table public.tenants, public.memberships, public.profiles, public.platform_roles
  from anon, authenticated;

grant select on table public.tenants, public.memberships, public.profiles, public.platform_roles
  to authenticated;
-- Only harmless profile columns may be changed by the user.
grant update (display_name, theme, memory_enabled, updated_at) on table public.profiles
  to authenticated;

create policy tenants_select_member on public.tenants
  for select to authenticated using (public.is_tenant_member(id));

create policy memberships_select_own on public.memberships
  for select to authenticated using (user_id = (select auth.uid()));

create policy profiles_select_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy platform_roles_select_own on public.platform_roles
  for select to authenticated using (user_id = (select auth.uid()));
