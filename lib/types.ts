export interface Profile {
  user_id: string;
  email: string;
  name: string | null;
  school: string | null;
  degree_program: string | null;
  grad_year: string | null;
  majors: string | null;
  concentrations: string | null;
  gpa: string | null;
  languages: string | null;
  leadership: string | null;
  skills: string | null;
  awards: string | null;
  target_industries: string | null;
  target_cities: string | null;
  home_state: string | null;
  long_term_goal: string | null;
  immediate_priority: string | null;
  immediate_priority_set_at: string | null;
  personal_background: string | null;
  writing_voice_rules: string | null;
  is_admin: boolean;
}

export interface VaultEntry {
  title: string;
  org: string;
  dates: string;
  bullets: string[];
}

export interface Vault {
  user_id: string;
  education: string | null;
  current_roles: VaultEntry[];
  professional_experience: VaultEntry[];
  leadership: string | null;
  skills: string | null;
  languages: string | null;
  personal_background: string | null;
  is_empty: boolean;
  updated_at: string;
}

export type JobStatus =
  | "Wishlist"
  | "Applied"
  | "Phone Screen"
  | "Interview"
  | "Offer"
  | "Rejected"
  | "Withdrawn";

export type Priority = "High" | "Medium" | "Low";
export type Tag = "Reach" | "Target" | "Safety";

export interface Job {
  id: string;
  user_id: string;
  company: string;
  role: string;
  location: string | null;
  link: string | null;
  status: JobStatus;
  priority: Priority;
  date_applied: string | null;
  deadline_date: string | null;
  interview_date: string | null;
  contact_name: string | null;
  contact_email: string | null;
  notes: string | null;
  pdf_link: string | null;
  tag: Tag | null;
  source_radar_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobStatusHistoryRow {
  id: string;
  job_id: string;
  status: JobStatus;
  changed_at: string;
}

export interface Contact {
  id: string;
  user_id: string;
  job_id: string | null;
  name: string;
  title: string | null;
  org: string | null;
  linkedin: string | null;
  relationship_type: string | null;
  priority: Priority;
  last_touchpoint: string | null;
  notes: string | null;
  referral_status: string | null;
  is_reference: boolean;
}

export interface OrgRadarCacheEntry {
  id: string;
  category: string;
  company: string;
  role: string | null;
  type: string | null;
  location: string | null;
  deadline: string | null;
  salary: string | null;
  prestige_tier: "Tier 1" | "Tier 2" | "Tier 3" | null;
  source_url: string | null;
  raw_summary: string | null;
  refreshed_at: string;
}

export interface PersonalRadarMatch {
  id: string;
  user_id: string;
  org_radar_cache_id: string;
  priority_match: boolean;
  urgent: boolean;
  new_find: boolean;
  why_blurb: string | null;
  org_radar_cache?: OrgRadarCacheEntry;
}

export interface PinnedResource {
  id: string;
  posted_by_admin_id: string;
  title: string;
  description: string | null;
  link: string | null;
  pinned_at: string;
}

export interface Goals {
  user_id: string;
  target_city: string | null;
  target_role: string | null;
  target_industry: string | null;
  target_salary: string | null;
  notes: string | null;
}

export interface Signal {
  id: string;
  category: "Talking Point" | "Timing Signal" | "Network Signal" | "Opportunity Alert";
  content: string;
  source_url: string | null;
  created_at: string;
}

export interface OrgProfile {
  id: number;
  org_name: string;
  school_email_domain: string;
  org_focus: string;
  org_partner_orgs: string;
  accent_violet: string;
  accent_indigo: string;
  accent_cyan: string;
  is_configured: boolean;
}
