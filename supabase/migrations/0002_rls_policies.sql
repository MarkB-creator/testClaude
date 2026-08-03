-- Row Level Security. Every personal table: auth.uid() = user_id only.
-- Shared tables: readable by any signed-in member, writable only by admins,
-- enforced server-side via the is_admin() function below (never a client flag).

-- ----------------------------------------------------------------------------
-- Helper: is_admin() reads the DB row for the CURRENT authenticated user only.
-- SECURITY DEFINER so it can read profiles regardless of caller's own RLS,
-- but it only ever evaluates auth.uid() - never a client-supplied id - so a
-- member cannot use it to check or spoof someone else's admin status.
-- ----------------------------------------------------------------------------
create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select p.is_admin from profiles p where p.user_id = auth.uid()),
    false
  );
$$;

-- ============================================================================
-- profiles
-- ============================================================================
alter table profiles enable row level security;

create policy "profiles_select_own" on profiles
  for select using (auth.uid() = user_id);

create policy "profiles_insert_own" on profiles
  for insert with check (auth.uid() = user_id);

create policy "profiles_update_own" on profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Admins may read/update other members' is_admin flag & basic directory info
-- (needed for the Admin Panel "promote member" feature). This is still gated
-- server-side by is_admin(), never a client-side flag.
create policy "profiles_admin_select_all" on profiles
  for select using (is_admin());

create policy "profiles_admin_update_all" on profiles
  for update using (is_admin()) with check (true);

-- ============================================================================
-- vaults
-- ============================================================================
alter table vaults enable row level security;

create policy "vaults_all_own" on vaults
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table vault_versions enable row level security;

create policy "vault_versions_all_own" on vault_versions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- jobs / job_status_history / contacts
-- ============================================================================
alter table jobs enable row level security;

create policy "jobs_all_own" on jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table job_status_history enable row level security;

create policy "job_status_history_all_own" on job_status_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table contacts enable row level security;

create policy "contacts_all_own" on contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- org_radar_cache: shared, read-only for members, write only for admins
-- ============================================================================
alter table org_radar_cache enable row level security;

create policy "org_radar_cache_select_all_members" on org_radar_cache
  for select using (auth.uid() is not null);

create policy "org_radar_cache_admin_write" on org_radar_cache
  for insert with check (is_admin());

create policy "org_radar_cache_admin_update" on org_radar_cache
  for update using (is_admin()) with check (is_admin());

create policy "org_radar_cache_admin_delete" on org_radar_cache
  for delete using (is_admin());

-- Note: the radar-refresh edge function writes with the service role key
-- (bypasses RLS entirely, server-side only) so members never need direct
-- insert access; the admin policies above exist for defense-in-depth /
-- direct-admin-triggered writes.

-- ============================================================================
-- personal_radar_matches / personal_priority_searches
-- ============================================================================
alter table personal_radar_matches enable row level security;

create policy "personal_radar_matches_all_own" on personal_radar_matches
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table personal_priority_searches enable row level security;

create policy "personal_priority_searches_all_own" on personal_priority_searches
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- pinned_resources: shared, read-only for members, write only for admins
-- ============================================================================
alter table pinned_resources enable row level security;

create policy "pinned_resources_select_all_members" on pinned_resources
  for select using (auth.uid() is not null);

create policy "pinned_resources_admin_insert" on pinned_resources
  for insert with check (is_admin() and posted_by_admin_id = auth.uid());

create policy "pinned_resources_admin_update" on pinned_resources
  for update using (is_admin()) with check (is_admin());

create policy "pinned_resources_admin_delete" on pinned_resources
  for delete using (is_admin());

-- ============================================================================
-- goals / narrative_arcs / signals
-- ============================================================================
alter table goals enable row level security;

create policy "goals_all_own" on goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table narrative_arcs enable row level security;

create policy "narrative_arcs_all_own" on narrative_arcs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table signals enable row level security;

create policy "signals_all_own" on signals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- today_widget_cache / ai_generated_documents / chat_messages
-- ============================================================================
alter table today_widget_cache enable row level security;

create policy "today_widget_cache_all_own" on today_widget_cache
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table ai_generated_documents enable row level security;

create policy "ai_generated_documents_all_own" on ai_generated_documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table chat_messages enable row level security;

create policy "chat_messages_all_own" on chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- org_profile: shared singleton. Any signed-in member can read it (needed for
-- accent colors / org name / school domain display). Only admins can write,
-- EXCEPT the very first write, which is allowed only when the row does not
-- yet exist (is_configured = false) - this is what lets the first admin run
-- the one-time setup wizard before any admin flag exists in `profiles`.
-- ============================================================================
alter table org_profile enable row level security;

-- Public select: org name / domain / focus / accent colors are needed on the
-- signed-out login screen (e.g. "sign in with your @school.edu email") and
-- contain nothing sensitive.
create policy "org_profile_select_public" on org_profile
  for select using (true);

create policy "org_profile_admin_update" on org_profile
  for update using (is_admin()) with check (is_admin());

-- Bootstrap insert is handled exclusively by scripts/seed-org.mjs using the
-- service role key (bypasses RLS) - there is intentionally no client-side
-- insert policy, so a member can never create or overwrite the org row
-- themselves, only an admin update (once the row + admin already exist).
