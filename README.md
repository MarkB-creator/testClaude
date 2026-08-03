# Career Intelligence Terminal — Club Edition

A private, per-member career intelligence app for your club: tracker, AI-generated
resumes/cover letters, a shared opportunity Radar, and a floating AI command layer.
Built with Next.js + Supabase (Postgres, Auth, Edge Functions) and deployed on Vercel.

See `DEPLOYMENT.md` for the full step-by-step setup.

## Stack

- **Frontend:** Next.js (App Router) on Vercel
- **Auth + DB:** Supabase — Postgres with Row Level Security, magic-link email auth
  restricted to your school domain
- **AI:** Supabase Edge Functions hold `ANTHROPIC_API_KEY` as a server-only secret;
  the frontend never talks to Anthropic directly

## Local development

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL/anon key + your ORG PROFILE
npm run seed:org             # writes the ORG PROFILE + admin email into Supabase
npm run dev
```

## Project layout

```
app/                  Next.js routes (Today, Tracker, Radar, Documents, Analytics,
                       Network, Long Game, Admin, Profile)
components/           React components, grouped by tab
lib/                  Supabase client helpers, shared types, utils
supabase/
  migrations/          Postgres schema + RLS policies + auth bootstrap
  functions/           Edge Functions (AI layer, document generator, radar sourcing, etc.)
scripts/seed-org.mjs   One-time ORG PROFILE seed script
```

## Security model

- Every personal table (`profiles`, `vaults`, `jobs`, `contacts`, `goals`, etc.) has an
  RLS policy of `auth.uid() = user_id` — enforced by Postgres itself, not just hidden
  in the UI.
- Shared tables (`org_profile`, `org_radar_cache`, `pinned_resources`) are readable by
  any signed-in member and writable only by admins, via a `is_admin()` SQL function
  that always evaluates the caller's own `auth.uid()`.
- `ANTHROPIC_API_KEY` lives only in Supabase Edge Function secrets — never in
  frontend code, never committed to the repo.
- Sign-ups are rejected outside your school's email domain via a Postgres trigger on
  `auth.users`, and the designated admin email is auto-promoted on first sign-in.
