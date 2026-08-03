import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminPanel from "@/components/admin/AdminPanel";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase.from("profiles").select("*").eq("user_id", user!.id).single();
  if (!profile?.is_admin) redirect("/today");

  const [{ data: org }, { data: members }, { data: pinned }] = await Promise.all([
    supabase.from("org_profile").select("*").eq("id", 1).single(),
    supabase.from("profiles").select("*").order("email"),
    supabase.from("pinned_resources").select("*").order("pinned_at", { ascending: false }),
  ]);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Admin Panel</h1>
      <AdminPanel userId={user!.id} org={org!} members={members ?? []} pinned={pinned ?? []} />
    </div>
  );
}
