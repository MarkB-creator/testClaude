import { createClient } from "@/lib/supabase/server";
import ImmediatePriorityPanel from "@/components/longgame/ImmediatePriorityPanel";
import GoalsPanel from "@/components/longgame/GoalsPanel";
import NarrativeArcBuilder from "@/components/longgame/NarrativeArcBuilder";
import SignalFeedPanel from "@/components/longgame/SignalFeedPanel";
import PinnedResources from "@/components/today/PinnedResources";

export default async function LongGamePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    { data: profile },
    { data: goals },
    { data: matches },
    { data: jobs },
    { data: pinned },
    { data: arcs },
    { data: signals },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", user!.id).single(),
    supabase.from("goals").select("*").eq("user_id", user!.id).maybeSingle(),
    supabase.from("personal_radar_matches").select("*, org_radar_cache(*)").eq("user_id", user!.id),
    supabase.from("jobs").select("*").eq("user_id", user!.id),
    supabase.from("pinned_resources").select("*").order("pinned_at", { ascending: false }),
    supabase
      .from("narrative_arcs")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase.from("signals").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(30),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Long Game</h1>
      <ImmediatePriorityPanel
        userId={user!.id}
        profile={profile!}
        matches={(matches as any) ?? []}
        trackedJobs={jobs ?? []}
      />
      <GoalsPanel userId={user!.id} goals={goals ?? null} gradYear={profile?.grad_year ?? null} />
      <PinnedResources resources={pinned ?? []} />
      <NarrativeArcBuilder initialArc={arcs?.[0]?.content ?? null} />
      <SignalFeedPanel initialSignals={signals ?? []} />
    </div>
  );
}
