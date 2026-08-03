import { createClient } from "@/lib/supabase/server";
import AnalyticsDashboard from "@/components/analytics/AnalyticsDashboard";

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: jobs }, { data: history }] = await Promise.all([
    supabase.from("jobs").select("*").eq("user_id", user!.id),
    supabase.from("job_status_history").select("*").eq("user_id", user!.id),
  ]);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Analytics</h1>
      <AnalyticsDashboard jobs={jobs ?? []} history={history ?? []} />
    </div>
  );
}
