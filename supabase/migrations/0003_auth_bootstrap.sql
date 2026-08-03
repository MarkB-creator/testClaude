-- Auth bootstrap: domain-restricted signup + automatic first-admin promotion.
--
-- org_bootstrap holds the admin email used only by the trigger below to decide
-- who becomes the first admin. It is never selectable by ordinary clients -
-- only by SECURITY DEFINER functions - so it can't be read or spoofed from
-- the frontend. It is seeded once by scripts/seed-org.mjs with the service
-- role key.
create table if not exists org_bootstrap (
  id smallint primary key default 1 check (id = 1),
  admin_email text not null
);

alter table org_bootstrap enable row level security;
-- Intentionally zero policies: no role (other than postgres/service_role,
-- which bypasses RLS) can select, insert, update or delete this table.

-- ----------------------------------------------------------------------------
-- Reject sign-ups from addresses outside the configured school domain.
-- Before the org has been configured (org_profile.is_configured = false),
-- only the designated admin_email may sign in at all, closing the race
-- where a stranger could grab the first account and self-promote.
-- ----------------------------------------------------------------------------
create or replace function restrict_signup_domain()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_domain text;
  v_configured boolean;
  v_admin_email text;
begin
  select school_email_domain, is_configured into v_domain, v_configured
  from org_profile where id = 1;

  select admin_email into v_admin_email from org_bootstrap where id = 1;

  if v_configured is not true then
    if v_admin_email is null or lower(new.email) <> lower(v_admin_email) then
      raise exception 'Signups are not yet open. Ask your club admin to finish setup.';
    end if;
    return new;
  end if;

  if v_domain is null or v_domain = '' then
    raise exception 'Signups are not yet open. Ask your club admin to finish setup.';
  end if;

  if lower(new.email) not like '%@' || lower(v_domain) then
    raise exception 'Sign-ups are restricted to % addresses.', v_domain;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_restrict_signup_domain on auth.users;
create trigger trg_restrict_signup_domain
  before insert on auth.users
  for each row execute function restrict_signup_domain();

-- ----------------------------------------------------------------------------
-- On first sign-in, create the member's profile row. If their email matches
-- org_bootstrap.admin_email, they become an admin automatically.
-- ----------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_email text;
  v_is_admin boolean := false;
begin
  select admin_email into v_admin_email from org_bootstrap where id = 1;

  if v_admin_email is not null and lower(new.email) = lower(v_admin_email) then
    v_is_admin := true;
  end if;

  insert into public.profiles (user_id, email, is_admin)
  values (new.id, new.email, v_is_admin)
  on conflict (user_id) do nothing;

  insert into public.vaults (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_handle_new_user on auth.users;
create trigger trg_handle_new_user
  after insert on auth.users
  for each row execute function handle_new_user();
