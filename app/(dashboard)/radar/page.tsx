import { createClient } from "@/lib/supabase/server";
import RadarBoard from "@/components/radar/RadarBoard";

export default async function RadarPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: matches } = await supabase
    .from("personal_radar_matches")
    .select("*, org_radar_cache(*)")
    .eq("user_id", user!.id)
    .order("computed_at", { ascending: false });

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Radar</h1>
      <RadarBoard userId={user!.id} initialMatches={(matches as any) ?? []} />
    </div>
  );
}
