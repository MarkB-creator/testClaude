import { createClient } from "@/lib/supabase/server";
import NetworkBoard from "@/components/network/NetworkBoard";

export default async function NetworkPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: contacts }, { data: jobs }] = await Promise.all([
    supabase.from("contacts").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    supabase.from("jobs").select("*").eq("user_id", user!.id),
  ]);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Network</h1>
      <NetworkBoard userId={user!.id} initialContacts={contacts ?? []} jobs={jobs ?? []} />
    </div>
  );
}
