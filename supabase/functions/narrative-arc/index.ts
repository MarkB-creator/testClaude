// Narrative Arc Builder: analyzes the vault and writes a throughline
// connecting the member's immediate priority to their longer-term goal.
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude } from "../_shared/anthropic.ts";

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user, client } = await requireUser(req);
    const [{ data: profile }, { data: vault }, { data: goals }] = await Promise.all([
      client.from("profiles").select("*").eq("user_id", user.id).single(),
      client.from("vaults").select("*").eq("user_id", user.id).single(),
      client.from("goals").select("*").eq("user_id", user.id).maybeSingle(),
    ]);

    const system = `Write a narrative arc for ${profile?.name ?? "this member"}: a short (150-250 word) first-person-ready throughline connecting their immediate priority to their longer-term career goal, grounded ONLY in facts from their vault and profile below. No em dashes, no corporate buzzwords, sharp and specific, sound like their own voice, not a generic career-coach template.
Immediate priority: ${profile?.immediate_priority ?? "none set"}
Long-term goal: ${profile?.long_term_goal ?? "none set"}
Goals detail: ${JSON.stringify(goals ?? {})}
Vault: ${JSON.stringify(vault ?? {})}
Personal background (only weave in if present, never assume): ${profile?.personal_background || "not provided"}

Return plain text only - no JSON, no markdown fences, just the narrative.`;

    const { text } = await callClaude({
      system,
      messages: [{ role: "user", content: "Write my narrative arc." }],
      webSearch: false,
      maxTokens: 1024,
    });

    const { data: saved } = await client
      .from("narrative_arcs")
      .insert({ user_id: user.id, content: text })
      .select()
      .single();

    return jsonResponse({ arc: saved });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
