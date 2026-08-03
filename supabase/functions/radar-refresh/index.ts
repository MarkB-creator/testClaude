// Admin-triggered (or scheduled) shared sourcing scan. This is the one
// expensive live-web-search call made once for the whole org, writing into
// org_radar_cache via the service-role client. Personal matching against
// this cache happens separately, per-member, with no further web search
// (see personal-radar-sync).
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdmin, getAdminClient } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

const CATEGORY_FRAMEWORK = [
  "Government & Public Sector",
  "Legislative Offices (home states)",
  "Strategy & Management Consulting",
  "Big Tech & Software",
  "Finance & Banking",
  "Industry-Specific Corporates",
  "Think Tanks & Policy Research",
  "Fellowships & Scholarships",
  "International/Multilateral Organizations",
  "Nonprofits & NGOs",
];

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    await requireAdmin(req);
    const admin = getAdminClient();

    const { data: org } = await admin.from("org_profile").select("*").eq("id", 1).single();
    const { data: members } = await admin
      .from("profiles")
      .select("target_industries, target_cities, home_state, majors, immediate_priority");

    const industries = new Set<string>();
    const cities = new Set<string>();
    const states = new Set<string>();
    const majors = new Set<string>();
    for (const m of members ?? []) {
      (m.target_industries ?? "").split(",").map((s: string) => s.trim()).filter(Boolean).forEach((s: string) => industries.add(s));
      (m.target_cities ?? "").split(",").map((s: string) => s.trim()).filter(Boolean).forEach((s: string) => cities.add(s));
      if (m.home_state) states.add(m.home_state);
      (m.majors ?? "").split(",").map((s: string) => s.trim()).filter(Boolean).forEach((s: string) => majors.add(s));
    }

    const relevantCategories = CATEGORY_FRAMEWORK.filter((cat) => {
      if (cat === "Legislative Offices (home states)") return states.size > 0;
      if (cat === "Industry-Specific Corporates") return majors.size > 0;
      return true; // let Claude itself skip categories with zero real matches
    });

    const system = `You are the shared opportunity-sourcing engine for ${org?.org_name ?? "a college career club"}.
Org focus / mission: ${org?.org_focus ?? "n/a"}
Known partner orgs / recruiters / alumni: ${org?.org_partner_orgs ?? "none listed"}
Aggregate member target industries: ${[...industries].join(", ") || "none listed"}
Aggregate member target cities: ${[...cities].join(", ") || "none listed"}
Member home states (for legislative office scanning): ${[...states].join(", ") || "none"}
Member majors: ${[...majors].join(", ") || "none listed"}

Use web search to find CURRENT, REAL, live opportunities (roles, fellowships, internships, programs) across these categories: ${relevantCategories.join("; ")}.
Skip any category where nothing genuinely relevant exists - do not pad with filler. Prefer opportunities with real open application windows over expired ones.

Respond with ONLY a JSON array, no markdown fences, of up to 40 objects of this exact shape:
{"category": "...", "company": "...", "role": "...", "type": "Internship|Full-time|Fellowship|Program", "location": "...", "deadline": "YYYY-MM-DD or null", "salary": "string or null", "prestige_tier": "Tier 1|Tier 2|Tier 3", "source_url": "...", "raw_summary": "one sentence on why this org would care"}`;

    const { text } = await callClaude({
      system,
      messages: [{ role: "user", content: "Run the shared sourcing scan now." }],
      webSearch: true,
      maxTokens: 8192,
    });

    const items = extractJson<any[]>(text);

    if (Array.isArray(items) && items.length > 0) {
      const rows = items.map((item) => ({
        category: item.category,
        company: item.company,
        role: item.role,
        type: item.type,
        location: item.location,
        deadline: item.deadline || null,
        salary: item.salary || null,
        prestige_tier: item.prestige_tier || null,
        source_url: item.source_url || null,
        raw_summary: item.raw_summary || null,
        refreshed_at: new Date().toISOString(),
      }));
      await admin.from("org_radar_cache").insert(rows);
    }

    return jsonResponse({ inserted: items?.length ?? 0 });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
