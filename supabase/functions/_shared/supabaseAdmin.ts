import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

// Service-role client: server-only, bypasses RLS. Never expose this key or
// this client to the browser - it is constructed exclusively inside edge
// functions from secrets set via `supabase secrets set`.
export function getAdminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// Per-request client scoped to the caller's own JWT, so every query still
// goes through RLS as that specific user - used to verify identity/admin
// status and to read/write data as-that-user rather than as service role.
export function getUserClient(req: Request): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const authHeader = req.headers.get("Authorization") ?? "";
  return createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function requireUser(req: Request) {
  const client = getUserClient(req);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) {
    throw new Error("Unauthorized");
  }
  return { user, client };
}

export async function requireAdmin(req: Request) {
  const { user, client } = await requireUser(req);
  const { data: profile } = await client
    .from("profiles")
    .select("is_admin")
    .eq("user_id", user.id)
    .single();
  if (!profile?.is_admin) {
    throw new Error("Forbidden: admin only");
  }
  return { user, client };
}
