import { createClient } from "@/lib/supabase/server";
import ProfileForm from "@/components/profile/ProfileForm";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase.from("profiles").select("*").eq("user_id", user!.id).single();

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Profile</h1>
      <ProfileForm userId={user!.id} profile={profile!} firstTime={!profile?.name} />
    </div>
  );
}
