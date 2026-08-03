// One-time (idempotent) seed: writes the ORG PROFILE from .env.local into
// Supabase using the service-role key. This is the only place the org's
// admin_email and school domain get set - never invented by Claude Code,
// always filled in by whoever is standing up this club instance.
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) config({ path: ".env.local" });
else config();

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ORG_NAME",
  "SCHOOL_EMAIL_DOMAIN",
  "ADMIN_EMAIL",
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  console.error("Fill these in .env.local before running `npm run seed:org`.");
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function main() {
  const domain = process.env.SCHOOL_EMAIL_DOMAIN.replace(/^@/, "");

  const { error: bootstrapError } = await supabase
    .from("org_bootstrap")
    .upsert({ id: 1, admin_email: process.env.ADMIN_EMAIL });
  if (bootstrapError) throw bootstrapError;

  const { error: orgError } = await supabase.from("org_profile").upsert({
    id: 1,
    org_name: process.env.ORG_NAME,
    school_email_domain: domain,
    org_focus: process.env.ORG_FOCUS ?? "",
    org_partner_orgs: process.env.ORG_PARTNER_ORGS ?? "",
    accent_violet: process.env.ACCENT_VIOLET || "#7c3aed",
    accent_indigo: process.env.ACCENT_INDIGO || "#6366f1",
    accent_cyan: process.env.ACCENT_CYAN || "#06b6d4",
    is_configured: true,
    updated_at: new Date().toISOString(),
  });
  if (orgError) throw orgError;

  console.log(`Org profile seeded for "${process.env.ORG_NAME}".`);
  console.log(`Sign-ups restricted to @${domain}. Admin: ${process.env.ADMIN_EMAIL}.`);
  console.log("The admin can now sign in with a magic link to become the first admin.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
