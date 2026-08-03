// Document generator: takes a tracker job (or a pasted JD) and produces
// Resume / Cover Letter / Interview Prep / Why This Company / Fit+ATS, all
// grounded in the member's own vault via a live web-search-backed Claude call.
import { handleOptions, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabaseAdmin.ts";
import { callClaude, extractJson } from "../_shared/anthropic.ts";

Deno.serve(async (req) => {
  const opt = handleOptions(req);
  if (opt) return opt;

  try {
    const { user, client } = await requireUser(req);
    const { job_id, job_description, company, role } = await req.json();

    let jobContext: Record<string, unknown> | null = null;
    if (job_id) {
      const { data } = await client.from("jobs").select("*").eq("id", job_id).eq("user_id", user.id).single();
      jobContext = data;
    }

    const targetCompany = jobContext?.company ?? company;
    const targetRole = jobContext?.role ?? role;
    if (!targetCompany || !targetRole) {
      return errorResponse("company and role (or job_id) are required");
    }

    const [{ data: profile }, { data: vault }] = await Promise.all([
      client.from("profiles").select("*").eq("user_id", user.id).single(),
      client.from("vaults").select("*").eq("user_id", user.id).single(),
    ]);

    if (!vault || vault.is_empty) {
      return errorResponse("Vault is empty. Complete the vault intake wizard first.", 422);
    }

    const toneMap: Record<string, string> = {
      "Government & Public Sector": "formal, confident",
      "Strategy & Management Consulting": "sharp, analytical",
      "Big Tech & Software": "direct, ambitious",
      "International/Multilateral Organizations": "warm, authoritative",
    };

    const voiceRules =
      profile?.writing_voice_rules ||
      "Zero em dashes. Zero corporate zombie words (leveraged/spearheaded/synergized/utilized/facilitated/impactful). High burstiness - dramatic sentence-length variation. High perplexity - unexpected but accurate word choice. Sounds like a sharp, ambitious young professional writing in their own first-person voice. Never invent metrics not present in the vault.";

    const system = `You are a career document generator for ${profile?.name ?? "a member"}, a ${profile?.degree_program ?? "student"} at ${profile?.school ?? "their school"} graduating ${profile?.grad_year ?? ""}.
WRITING STANDARD (apply strictly): ${voiceRules}
MEMBER VAULT (the ONLY source of factual claims about their background - never invent experience, employers, or numbers not present here):
${JSON.stringify(vault)}
MEMBER PROFILE CONTEXT: ${JSON.stringify({
      majors: profile?.majors,
      skills: profile?.skills,
      awards: profile?.awards,
      leadership: profile?.leadership,
      languages: profile?.languages,
      target_industries: profile?.target_industries,
      personal_background: profile?.personal_background || null,
    })}
TARGET: ${targetRole} at ${targetCompany}.
${job_description ? `JOB DESCRIPTION:\n${job_description}` : ""}

Use web search to find current, specific facts about ${targetCompany} (mission, recent news, culture, what they look for) to ground the cover letter hook, "why this company" paragraph, and interview prep.

Respond with ONLY a single JSON object, no markdown fences, of this exact shape:
{
  "resume": { "summary": "one-line positioning statement", "sections": [{"heading": "EDUCATION", "items": ["..."]}, {"heading": "EXPERIENCE", "items": ["..."]}, {"heading": "LEADERSHIP", "items": ["..."]}, {"heading": "SKILLS", "items": ["..."]}] },
  "cover_letter": "three paragraphs, signed with the member's first name, tone: ${toneMap[profile?.target_industries] ?? "matched to the target type"}",
  "interview_prep": [ {"question": "...", "star_framework": {"situation": "...", "task": "...", "action": "...", "result": "..."}} ],
  "why_this_company": "one sharp specific researched paragraph",
  "fit_score": { "score": 0, "year_in_school_context": "...", "working_for": ["..."], "working_against": ["..."], "what_moves_the_needle": ["..."], "typical_candidate_profile": "..." },
  "ats": { "score": 0, "matched_keywords": ["..."], "missed_keywords": ["..."] }
}
interview_prep must contain exactly 5 questions, each with a STAR framework built ONLY from vault content.`;

    const { text } = await callClaude({
      system,
      messages: [{ role: "user", content: `Generate the full document bundle for ${targetRole} at ${targetCompany}.` }],
      webSearch: true,
      maxTokens: 8192,
    });

    const bundle = extractJson(text);

    const rows = ["resume", "cover_letter", "interview_prep", "why_company", "fit_ats"].map((docType) => ({
      user_id: user.id,
      job_id: job_id ?? null,
      doc_type: docType,
      content:
        docType === "cover_letter"
          ? { text: bundle.cover_letter }
          : docType === "why_company"
          ? { text: bundle.why_this_company }
          : docType === "fit_ats"
          ? { fit: bundle.fit_score, ats: bundle.ats }
          : bundle[docType],
    }));

    await client.from("ai_generated_documents").insert(rows);

    return jsonResponse({ bundle });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Unknown error", 500);
  }
});
