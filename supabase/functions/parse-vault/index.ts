// Vault intake wizard, resume-parse path: takes pasted resume/LinkedIn text
// and structures it into the vault schema. Never invents experience - if a
// section isn't present in the pasted text, it comes back empty for the
// member to fill in manually on the review screen.
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user } = await requireUser(req);
    const { raw_text } = await req.json();
    if (!raw_text || typeof raw_text !== "string") {
      return errorResponse("raw_text is required");
    }

    const system = `Parse the pasted resume or LinkedIn export below into structured JSON. Extract ONLY what is explicitly present - never invent employers, titles, dates, or bullet points. If a section is absent, return an empty array/string for it; the member will fill it in manually.
Respond with ONLY a JSON object, no markdown fences, of this exact shape:
{
  "current_roles": [{"title": "...", "org": "...", "dates": "...", "bullets": ["..."]}],
  "professional_experience": [{"title": "...", "org": "...", "dates": "...", "bullets": ["..."]}],
  "education": "one string summarizing school/degree/dates if present, else empty string",
  "skills": "comma-separated string if present, else empty string",
  "languages": "comma-separated string if present, else empty string",
  "leadership": "string if present, else empty string"
}`;

    const { text } = await callClaude({
      system,
      messages: [{ role: "user", content: raw_text }],
      webSearch: false,
      maxTokens: 4096,
    });

    const parsed = extractJson(text);
    return jsonResponse({ parsed, user_id: user.id });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
