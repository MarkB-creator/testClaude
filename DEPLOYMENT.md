# Deployment Walkthrough

This gets your club's instance live on its own URL. It assumes free-tier Supabase
and Vercel accounts. Steps that need YOUR credentials (creating projects, pasting
keys) can't be done by Claude Code on your behalf — those steps are marked **(you do
this)** below.

## 1. Create your Supabase project — (you do this)

1. Go to supabase.com, sign in, and create a new project.
2. Once it's provisioned, go to **Project Settings → API** and copy:
   - `Project URL` → this is `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (keep this secret!) → this is `SUPABASE_SERVICE_ROLE_KEY`
3. Paste all three into a `.env.local` file at the project root (copy `.env.example`
   first).

## 2. Fill in your ORG PROFILE — (you do this)

Still in `.env.local`, fill in:

```
ORG_NAME=...
SCHOOL_EMAIL_DOMAIN=youruniversity.edu     # no leading @
ORG_FOCUS=...
ORG_PARTNER_ORGS=...
ADMIN_EMAIL=you@youruniversity.edu
```

## 3. Install the Supabase CLI and link your project

```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>   # found in your Supabase project URL
```

## 4. Push the database schema

```bash
supabase db push
```

This runs every migration in `supabase/migrations/` in order: the core schema, RLS
policies, and the auth domain-restriction + first-admin-promotion triggers.

## 5. Set Edge Function secrets — (you do this, needs your Anthropic key)

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
```

Get an API key from console.anthropic.com if you don't have one yet. This key is
never stored anywhere in the repo or the frontend — only as a Supabase secret.

## 6. Deploy the Edge Functions

```bash
supabase functions deploy ai-command
supabase functions deploy generate-documents
supabase functions deploy radar-refresh
supabase functions deploy personal-radar-sync
supabase functions deploy today-widget
supabase functions deploy signal-feed
supabase functions deploy parse-vault
supabase functions deploy narrative-arc
```

## 7. Seed your org profile

```bash
npm install
npm run seed:org
```

This writes your ORG PROFILE into the shared `org_profile` row and records your
`ADMIN_EMAIL` so the first person to sign in with that address is auto-promoted to
admin. Signups are locked to that one admin address until this step runs, and to your
school domain after.

## 8. Configure Supabase Auth redirect URLs — (you do this)

In the Supabase dashboard: **Authentication → URL Configuration**, set:
- Site URL: your production URL (see step 9)
- Redirect URLs: `https://<your-vercel-domain>/auth/callback` (add `http://localhost:3000/auth/callback` too for local dev)

## 9. Deploy to Vercel — (you do this)

1. Push this repo to GitHub (or your git host of choice).
2. Go to vercel.com → New Project → import the repo.
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (do **not** add the service role key or Anthropic key here — they only live in
   Supabase secrets, never in Vercel/frontend env)
4. Deploy. Once it's live, go back to step 8 and set the Site URL / redirect URL to
   your real Vercel domain.

## 10. Sign in as admin

Go to your live URL, sign in with `ADMIN_EMAIL`. You'll land in the app as the first
admin. From the **Admin Panel** you can:
- Trigger the first Radar sourcing scan
- Pin resources for the whole club
- Promote other members to admin
- Edit org name / focus / partner orgs / accent colors later

Every other member signs up with their own `@{SCHOOL_EMAIL_DOMAIN}` email and fills
in their own Member Profile and Vault the first time they log in.
