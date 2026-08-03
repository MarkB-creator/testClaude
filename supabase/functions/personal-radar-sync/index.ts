// Personal matching layer: filters org_radar_cache against the caller's own
// target industries/cities/immediate priority. No web search for entries
// already in the shared cache - that cost was already paid once by
// radar-refresh. Only when the member's immediate priority has zero matches
// in the cache does this fall back to ONE live personal search per day
// (rate-limited via personal_priority_searches).
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

function isUrgent(deadline: string | null): boolean {
  if (!deadline) return false;
  const days = (new Date(deadline).getTime() - Date.now()) / 86400000;
  return days >= 0 && days <= 60;
}

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user, client } = await requireUser(req);

    const [{ data: profile }, { data: vault }, { data: cache }, { data: existingMatches }] = await Promise.all([
      client.from("profiles").select("*").eq("user_id", user.id).single(),
      client.from("vaults").select("*").eq("user_id", user.id).single(),
      client.from("org_radar_cache").select("*").order("refreshed_at", { ascending: false }),
      client.from("personal_radar_matches").select("org_radar_cache_id"),
    ]);

    const alreadyMatched = new Set((existingMatches ?? []).map((m) => m.org_radar_cache_id));
    const targetIndustries = (profile?.target_industries ?? "").toLowerCase();
    const targetCities = (profile?.target_cities ?? "").toLowerCase();
    const priority = (profile?.immediate_priority ?? "").toLowerCase();

    const newEntries = (cache ?? []).filter((c) => !alreadyMatched.has(c.id));
    let priorityMatchCount = 0;

    if (newEntries.length > 0) {
      const rows = [];
      for (const entry of newEntries) {
        const haystack = `${entry.company} ${entry.role} ${entry.category} ${entry.location}`.toLowerCase();
        const industryHit = targetIndustries
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean)
          .some((ind: string) => haystack.includes(ind));
        const cityHit = targetCities
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean)
          .some((c: string) => haystack.includes(c));
        const priorityHit = priority.length > 0 && priority.split(" ").filter((w) => w.length > 3).some((w) => haystack.includes(w));
        const priorityMatch = industryHit || cityHit || priorityHit;
        if (priorityMatch) priorityMatchCount++;

        rows.push({
          user_id: user.id,
          org_radar_cache_id: entry.id,
          priority_match: priorityMatch,
          urgent: isUrgent(entry.deadline),
          new_find:
            new Date(entry.refreshed_at).getTime() > Date.now() - 7 * 86400000,
          why_blurb: null as string | null,
        });
      }

      // Generate why-blurbs for priority matches only (bounded cost, no web search).
      const toExplain = rows.filter((r) => r.priority_match).slice(0, 15);
      if (toExplain.length > 0 && vault) {
        const system = `You write one-sentence "why this fits ${profile?.name ?? "this member"}" blurbs grounded ONLY in their vault. Vault: ${JSON.stringify(
          vault
        )}. Respond with ONLY a JSON array of strings, same length and order as the input list, no markdown fences.`;
        const list = toExplain.map((r) => {
          const entry = newEntries.find((e) => e.id === r.org_radar_cache_id)!;
          return `${entry.role} at ${entry.company} (${entry.category})`;
        });
        try {
          const { text } = await callClaude({
            system,
            messages: [{ role: "user", content: JSON.stringify(list) }],
            webSearch: false,
            maxTokens: 1024,
          });
          const blurbs = extractJson<string[]>(text);
          toExplain.forEach((r, i) => (r.why_blurb = blurbs[i] ?? null));
        } catch {
          // non-fatal; blurbs stay null
        }
      }

      await client.from("personal_radar_matches").insert(rows);
    }

    // Fallback: immediate priority has zero cache matches at all -> one
    // rate-limited live search per day.
    let fallbackUsed = false;
    if (profile?.immediate_priority && priorityMatchCount === 0) {
      const today = new Date().toISOString().slice(0, 10);
      const { data: existingSearch } = await client
        .from("personal_priority_searches")
        .select("id")
        .eq("user_id", user.id)
        .eq("searched_on", today)
        .maybeSingle();

      if (!existingSearch) {
        const system = `Find 1-3 real, current opportunities matching this member's immediate priority: "${profile.immediate_priority}". Target industries: ${profile.target_industries ?? "n/a"}. Target cities: ${profile.target_cities ?? "n/a"}. Use web search. Respond with ONLY a JSON array, no markdown fences, shape: [{"category":"Personal Priority Search","company":"...","role":"...","type":"...","location":"...","deadline":"YYYY-MM-DD or null","salary":"string or null","prestige_tier":"Tier 1|Tier 2|Tier 3","source_url":"...","raw_summary":"..."}]`;
        const { text } = await callClaude({
          system,
          messages: [{ role: "user", content: "Run the fallback personal priority search." }],
          webSearch: true,
          maxTokens: 2048,
        });
        const items = extractJson<any[]>(text);
        for (const item of items ?? []) {
          const { data: inserted } = await client
            .from("org_radar_cache")
            .insert({ ...item, refreshed_at: new Date().toISOString() })
            .select()
            .single();
          if (inserted) {
            await client.from("personal_radar_matches").insert({
              user_id: user.id,
              org_radar_cache_id: inserted.id,
              priority_match: true,
              urgent: isUrgent(inserted.deadline),
              new_find: true,
              why_blurb: inserted.raw_summary,
            });
          }
        }
        await client.from("personal_priority_searches").insert({
          user_id: user.id,
          searched_on: today,
          query: profile.immediate_priority,
        });
        fallbackUsed = true;
      }
    }

    return jsonResponse({ newMatches: newEntries.length, fallbackUsed });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
