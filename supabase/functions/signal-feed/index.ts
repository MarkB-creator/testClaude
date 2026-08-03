// Real-Time Industry Signal Feed: live web search categorized into
// Talking Point / Timing Signal / Network Signal / Opportunity Alert.
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user, client } = await requireUser(req);
    const { data: profile } = await client.from("profiles").select("*").eq("user_id", user.id).single();

    const system = `Find 4-6 current, real industry signals relevant to ${profile?.name ?? "this member"}, who targets ${
      profile?.target_industries ?? "their field"
    } roles in ${profile?.target_cities ?? "their target cities"}. Long-term goal: ${profile?.long_term_goal ?? "n/a"}. Immediate priority: ${
      profile?.immediate_priority ?? "n/a"
    }.
Use web search for real, current news/announcements/trends from the last 30 days.
Respond with ONLY a JSON array, no markdown fences: [{"category": "Talking Point|Timing Signal|Network Signal|Opportunity Alert", "content": "one or two sentences", "source_url": "..."}]`;

    const { text } = await callClaude({
      system,
      messages: [{ role: "user", content: "Generate today's signal feed." }],
      webSearch: true,
      maxTokens: 2048,
    });

    const items = extractJson<any[]>(text);
    const rows = (items ?? []).map((i) => ({
      user_id: user.id,
      category: i.category,
      content: i.content,
      source_url: i.source_url || null,
    }));

    if (rows.length > 0) {
      await client.from("signals").insert(rows);
    }

    return jsonResponse({ signals: rows });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
