// "What Should I Do Today" widget. Caches once per calendar day per member;
// pass { force: true } for the manual refresh button.
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user, client } = await requireUser(req);
    const { force } = await req.json().catch(() => ({ force: false }));

    const today = new Date().toISOString().slice(0, 10);
    const { data: cached } = await client
      .from("today_widget_cache")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (cached && cached.generated_on === today && !force) {
      return jsonResponse({ ...safeParse(cached.content), cached: true });
    }

    const [{ data: profile }, { data: jobs }, { data: matches }] = await Promise.all([
      client.from("profiles").select("*").eq("user_id", user.id).single(),
      client.from("jobs").select("*").eq("user_id", user.id),
      client
        .from("personal_radar_matches")
        .select("*, org_radar_cache(*)")
        .eq("user_id", user.id)
        .eq("priority_match", true),
    ]);

    const system = `You are a terse, high-signal career coach writing today's action item(s) for ${profile?.name ?? "a member"}.
Immediate priority: ${profile?.immediate_priority ?? "none set"}.
Tracker snapshot: ${JSON.stringify(jobs ?? [])}
Priority-matched radar opportunities: ${JSON.stringify((matches ?? []).map((m: any) => m.org_radar_cache))}

Weigh your recommendation toward the immediate priority first, then general pipeline health (stale applications 21+ days, upcoming deadlines, missing follow-ups). Write 2-4 short sentences, direct and specific, no fluff, no em dashes, no corporate buzzwords. If nothing urgent exists, say so plainly and suggest one constructive next step.

Also estimate the typical end-to-end application-cycle window (from opening to decision) for the kind of goal in "immediate priority" - e.g. "government fellowships typically run 8-12 weeks from application to offer." If no immediate priority is set, use null.

Respond with ONLY a JSON object, no markdown fences: {"recommendation": "...", "priority_window_estimate": "string or null"}`;

    const { text } = await callClaude({
      system,
      messages: [{ role: "user", content: "What should I do today?" }],
      webSearch: false,
      maxTokens: 512,
    });

    let parsed: { recommendation: string; priority_window_estimate: string | null };
    try {
      parsed = extractJson(text);
    } catch {
      parsed = { recommendation: text, priority_window_estimate: null };
    }

    await client.from("today_widget_cache").upsert({
      user_id: user.id,
      content: JSON.stringify(parsed),
      generated_on: today,
      updated_at: new Date().toISOString(),
    });

    return jsonResponse({ ...parsed, cached: false });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});

function safeParse(content: string | null) {
  try {
    return content ? JSON.parse(content) : { recommendation: "", priority_window_estimate: null };
  } catch {
    return { recommendation: content ?? "", priority_window_estimate: null };
  }
}
