import { createClient } from "@/lib/supabase/server";
import DocumentsClient from "@/components/documents/DocumentsClient";

export default async function DocumentsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: vault }, { data: profile }, { data: jobs }] = await Promise.all([
    supabase.from("vaults").select("*").eq("user_id", user!.id).single(),
    supabase.from("profiles").select("*").eq("user_id", user!.id).single(),
    supabase.from("jobs").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
  ]);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Documents</h1>
      <DocumentsClient userId={user!.id} vault={vault} profile={profile} jobs={jobs ?? []} />
    </div>
  );
}
