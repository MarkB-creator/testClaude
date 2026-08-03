import { createClient } from "@/lib/supabase/server";
import TrackerBoard from "@/components/tracker/TrackerBoard";

export default async function TrackerPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: jobs }, { data: contacts }] = await Promise.all([
    supabase.from("jobs").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    supabase.from("contacts").select("*").eq("user_id", user!.id),
  ]);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Tracker</h1>
      <TrackerBoard userId={user!.id} initialJobs={jobs ?? []} initialContacts={contacts ?? []} />
    </div>
  );
}
