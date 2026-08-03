// AI Command Layer: floating chat. Injects the caller's own tracker, vault,
// goals and immediate priority as context (fetched server-side through a
// user-scoped client, so RLS guarantees it is only ever their own rows), then
// calls Claude with web search enabled. Claude may propose structured
// actions (add a job, update a status) which are executed through the same
// user-scoped client - so an action can never touch another member's data.
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

type Action =
  | { type: "add_job"; payload: Record<string, unknown> }
  | { type: "update_job_status"; payload: { job_id: string; status: string } }
  | { type: "none" };

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user, client } = await requireUser(req);
    const { message, history } = await req.json();
    if (!message || typeof message !== "string") {
      return errorResponse("message is required");
    }

    const [{ data: profile }, { data: vault }, { data: goals }, { data: jobs }] =
      await Promise.all([
        client.from("profiles").select("*").eq("user_id", user.id).single(),
        client.from("vaults").select("*").eq("user_id", user.id).single(),
        client.from("goals").select("*").eq("user_id", user.id).maybeSingle(),
        client
          .from("jobs")
          .select("id, company, role, status, priority, deadline_date, tag")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

    const context = {
      profile: profile ?? null,
      immediate_priority: profile?.immediate_priority ?? null,
      goals: goals ?? null,
      vault_summary: vault ?? null,
      tracker: jobs ?? [],
    };

    const system = `You are the AI Command Layer inside a private career intelligence app for ${profile?.name ?? "a member"}.
You have their real tracker, vault, and goals as JSON context below - use it, never invent facts not present in it.
CONTEXT:
${JSON.stringify(context)}

When the member asks you to take an action you can perform (add a job to their tracker, update a job's status), respond with a JSON object of the exact shape:
{"reply": "<plain text reply to show the member>", "actions": [{"type": "add_job", "payload": {"company": "...", "role": "...", "location": "...", "link": "...", "status": "Wishlist", "priority": "Medium", "tag": "Target"}} ]}
or {"reply": "...", "actions": [{"type": "update_job_status", "payload": {"job_id": "<uuid from tracker context>", "status": "Applied"}}]}
If no action is needed, respond with {"reply": "...", "actions": []}.
Always return ONLY that JSON object, nothing else - no markdown fences.
Writing standard: zero em dashes, zero corporate buzzwords (leveraged/spearheaded/synergized/utilized/facilitated/impactful), sound like a sharp first-person young professional. ${
      profile?.writing_voice_rules ? `Member's custom voice rules: ${profile.writing_voice_rules}` : ""
    }`;

    const messages = [
      ...(Array.isArray(history) ? history : []),
      { role: "user" as const, content: message },
    ];

    const { text } = await callClaude({ system, messages, webSearch: true, maxTokens: 2048 });

    let parsed: { reply: string; actions: Action[] };
    try {
      parsed = extractJson(text);
    } catch {
      parsed = { reply: text, actions: [] };
    }

    const results: unknown[] = [];
    for (const action of parsed.actions ?? []) {
      if (action.type === "add_job") {
        const { data, error } = await client
          .from("jobs")
          .insert({ ...action.payload, user_id: user.id })
          .select()
          .single();
        if (!error) results.push({ type: "add_job", job: data });
      } else if (action.type === "update_job_status") {
        const { job_id, status } = action.payload;
        const { data, error } = await client
          .from("jobs")
          .update({ status })
          .eq("id", job_id)
          .eq("user_id", user.id)
          .select()
          .single();
        if (!error) {
          await client.from("job_status_history").insert({
            job_id,
            user_id: user.id,
            status,
          });
          results.push({ type: "update_job_status", job: data });
        }
      }
    }

    await client.from("chat_messages").insert([
      { user_id: user.id, role: "user", content: message },
      { user_id: user.id, role: "assistant", content: parsed.reply },
    ]);

    return jsonResponse({ reply: parsed.reply, actionResults: results });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
