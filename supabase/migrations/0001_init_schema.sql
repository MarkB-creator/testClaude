-- Career Intelligence Terminal — Club Edition
-- Core schema. All tables use uuid primary keys unless noted.

create extension if not exists "pgcrypto";

-- ============================================================================
-- ORG PROFILE (singleton, shared, admin-writable)
-- ============================================================================
create table if not exists org_profile (
  id smallint primary key default 1 check (id = 1),
  org_name text not null default '',
  school_email_domain text not null default '',
  org_focus text not null default '',
  org_partner_orgs text not null default '',
  accent_violet text not null default '#7c3aed',
  accent_indigo text not null default '#6366f1',
  accent_cyan text not null default '#06b6d4',
  is_configured boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ADMINS / PROFILES
-- ============================================================================
create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  school text,
  degree_program text,
  grad_year text,
  majors text,
  concentrations text,
  gpa text,
  languages text,
  leadership text,
  skills text,
  awards text,
  target_industries text,
  target_cities text,
  home_state text,
  long_term_goal text,
  immediate_priority text,
  immediate_priority_set_at timestamptz,
  personal_background text,
  writing_voice_rules text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vaults (
  user_id uuid primary key references auth.users(id) on delete cascade,
  education text,
  current_roles jsonb not null default '[]',
  professional_experience jsonb not null default '[]',
  leadership text,
  skills text,
  languages text,
  personal_background text,
  is_empty boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists vault_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  snapshot jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- TRACKER
-- ============================================================================
create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null,
  role text not null,
  location text,
  link text,
  status text not null default 'Wishlist'
    check (status in ('Wishlist','Applied','Phone Screen','Interview','Offer','Rejected','Withdrawn')),
  priority text not null default 'Medium' check (priority in ('High','Medium','Low')),
  date_applied date,
  deadline_date date,
  interview_date date,
  contact_name text,
  contact_email text,
  notes text,
  pdf_link text,
  tag text check (tag in ('Reach','Target','Safety') or tag is null),
  source_radar_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists job_status_history (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null,
  changed_at timestamptz not null default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  name text not null,
  title text,
  org text,
  linkedin text,
  relationship_type text,
  priority text default 'Medium' check (priority in ('High','Medium','Low')),
  last_touchpoint date,
  notes text,
  referral_status text,
  is_reference boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- RADAR (shared sourcing + personal matching)
-- ============================================================================
create table if not exists org_radar_cache (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  company text not null,
  role text,
  type text,
  location text,
  deadline date,
  salary text,
  prestige_tier text check (prestige_tier in ('Tier 1','Tier 2','Tier 3') or prestige_tier is null),
  source_url text,
  raw_summary text,
  refreshed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists personal_radar_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  org_radar_cache_id uuid not null references org_radar_cache(id) on delete cascade,
  priority_match boolean not null default false,
  urgent boolean not null default false,
  new_find boolean not null default false,
  why_blurb text,
  computed_at timestamptz not null default now(),
  unique(user_id, org_radar_cache_id)
);

create table if not exists personal_priority_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  searched_on date not null default current_date,
  query text,
  created_at timestamptz not null default now(),
  unique(user_id, searched_on)
);

-- ============================================================================
-- PINNED RESOURCES (admin-authored, org-wide)
-- ============================================================================
create table if not exists pinned_resources (
  id uuid primary key default gen_random_uuid(),
  posted_by_admin_id uuid not null references auth.users(id),
  title text not null,
  description text,
  link text,
  pinned_at timestamptz not null default now()
);

-- ============================================================================
-- GOALS / LONG GAME
-- ============================================================================
create table if not exists goals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  target_city text,
  target_role text,
  target_industry text,
  target_salary text,
  notes text,
  updated_at timestamptz not null default now()
);

create table if not exists narrative_arcs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('Talking Point','Timing Signal','Network Signal','Opportunity Alert')),
  content text not null,
  source_url text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- AI / CACHE TABLES
-- ============================================================================
create table if not exists today_widget_cache (
  user_id uuid primary key references auth.users(id) on delete cascade,
  content text,
  generated_on date not null default current_date,
  updated_at timestamptz not null default now()
);

create table if not exists ai_generated_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  doc_type text not null check (doc_type in ('resume','cover_letter','interview_prep','why_company','fit_ats')),
  content jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_jobs_user on jobs(user_id);
create index if not exists idx_contacts_user on contacts(user_id);
create index if not exists idx_personal_radar_user on personal_radar_matches(user_id);
create index if not exists idx_job_status_history_job on job_status_history(job_id);
create index if not exists idx_chat_messages_user on chat_messages(user_id, created_at);
