import { createClient } from "@/lib/supabase/server";
import TodayWidget from "@/components/today/TodayWidget";
import PinnedResources from "@/components/today/PinnedResources";
import { NextDeadlineCard, LastAppliedCard, VaultStatusCard } from "@/components/today/StatusCards";
import MomentumMode from "@/components/today/MomentumMode";
import { Card, CardTitle } from "@/components/ui/Card";

export default async function TodayPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: jobs }, { data: vault }, { data: pinned }, { count: radarMatchCount }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", user!.id).single(),
      supabase.from("jobs").select("*").eq("user_id", user!.id),
      supabase.from("vaults").select("*").eq("user_id", user!.id).single(),
      supabase.from("pinned_resources").select("*").order("pinned_at", { ascending: false }),
      supabase
        .from("personal_radar_matches")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .eq("priority_match", true),
    ]);

  return (
    <div className="space-y-6">
      <TodayWidget
        immediatePriority={profile?.immediate_priority ?? null}
        prioritySetAt={profile?.immediate_priority_set_at ?? null}
        radarMatchCount={radarMatchCount ?? 0}
      />
      <PinnedResources resources={pinned ?? []} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <NextDeadlineCard jobs={jobs ?? []} />
        <LastAppliedCard jobs={jobs ?? []} />
        <VaultStatusCard vault={vault ?? null} />
      </div>
      <Card>
        <CardTitle>Momentum Mode</CardTitle>
        <MomentumMode jobs={jobs ?? []} />
      </Card>
    </div>
  );
}
