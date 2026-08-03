// Thin wrapper around the Anthropic Messages API for use inside Supabase
// Edge Functions. ANTHROPIC_API_KEY is a server-only secret (`supabase
// secrets set ANTHROPIC_API_KEY=...`) - it never reaches the frontend.

const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-4-6";

export interface AnthropicMessage {
  role: "user" | "assistant";
  content: string;
}

interface CallOptions {
  system?: string;
  messages: AnthropicMessage[];
  webSearch?: boolean;
  maxTokens?: number;
}

export async function callClaude({
  system,
  messages,
  webSearch = false,
  maxTokens = 4096,
}: CallOptions): Promise<{ text: string; raw: any }> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not configured");

  const body: Record<string, unknown> = {
    model: MODEL,
    max_tokens: maxTokens,
    messages,
  };
  if (system) body.system = system;
  if (webSearch) {
    body.tools = [{ type: "web_search_20250305", name: "web_search" }];
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${errText}`);
  }

  const data = await res.json();

  // Concatenate all text blocks (web-search tool-use turns include
  // server_tool_use / web_search_tool_result blocks alongside text blocks).
  const text = (data.content ?? [])
    .filter((block: any) => block.type === "text")
    .map((block: any) => block.text)
    .join("\n")
    .trim();

  return { text, raw: data };
}

// Best-effort JSON extraction: Claude is instructed to respond with a single
// JSON object; this strips markdown code fences if present and parses it.
export function extractJson<T = any>(text: string): T {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  return JSON.parse(cleaned) as T;
}
