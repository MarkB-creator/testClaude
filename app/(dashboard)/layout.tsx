import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SideNav from "@/components/nav/SideNav";
import type { Notification } from "@/components/nav/NotificationBell";
import FloatingChat from "@/components/chat/FloatingChat";
import { ToastProvider } from "@/components/ui/UndoToast";
import { daysSince, daysUntil } from "@/lib/utils";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: org }, { data: jobs }, { data: contacts }, { data: vault }, { data: urgentMatches }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
      supabase.from("org_profile").select("*").eq("id", 1).maybeSingle(),
      supabase.from("jobs").select("*").eq("user_id", user.id),
      supabase.from("contacts").select("*").eq("user_id", user.id),
      supabase.from("vaults").select("*").eq("user_id", user.id).single(),
      supabase
        .from("personal_radar_matches")
        .select("*, org_radar_cache(company, role, deadline)")
        .eq("user_id", user.id)
        .eq("urgent", true),
    ]);

  if (!org?.is_configured) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 text-center">
        <div className="glass rounded-2xl p-8 max-w-md">
          <h1 className="text-lg font-semibold mb-2">Setup in progress</h1>
          <p className="text-sm text-gray-400">
            This club instance hasn&apos;t finished ORG PROFILE setup yet. Once your admin runs the
            seeding step, you&apos;ll be able to use the app.
          </p>
        </div>
      </main>
    );
  }

  const notifications: Notification[] = [];
  for (const job of jobs ?? []) {
    const overdue = daysUntil(job.deadline_date);
    if (overdue !== null && overdue <= 7 && overdue >= 0) {
      notifications.push({
        id: `deadline-${job.id}`,
        message: `${job.company} deadline in ${overdue}d`,
        severity: "red",
      });
    }
    if (job.status === "Applied") {
      const stale = daysSince(job.date_applied);
      if (stale !== null && stale >= 21) {
        notifications.push({
          id: `stale-${job.id}`,
          message: `${job.company} has been "Applied" for ${stale} days with no update`,
          severity: "amber",
        });
      }
    }
    if (job.status === "Interview" && job.interview_date) {
      const until = daysUntil(job.interview_date);
      if (until !== null && until >= 0 && until <= 3) {
        notifications.push({
          id: `interview-${job.id}`,
          message: `Interview with ${job.company} in ${until}d`,
          severity: "red",
        });
      }
    }
  }
  for (const contact of contacts ?? []) {
    const since = daysSince(contact.last_touchpoint);
    if (since !== null && since >= 14) {
      notifications.push({
        id: `followup-${contact.id}`,
        message: `Follow up with ${contact.name} — ${since} days since last touchpoint`,
        severity: "amber",
      });
    }
  }
  if (vault && !vault.is_empty) {
    const stale = daysSince(vault.updated_at);
    if (stale !== null && stale >= 28) {
      notifications.push({
        id: "vault-stale",
        message: `Your vault hasn't been updated in ${stale} days`,
        severity: "gray",
      });
    }
  }
  for (const m of urgentMatches ?? []) {
    const cache = (m as any).org_radar_cache;
    if (cache) {
      notifications.push({
        id: `radar-${m.id}`,
        message: `Urgent Radar match: ${cache.role ?? ""} at ${cache.company}`,
        severity: "red",
      });
    }
  }

  return (
    <ToastProvider>
      <div
        style={
          {
            "--accent-violet": org.accent_violet,
            "--accent-indigo": org.accent_indigo,
            "--accent-cyan": org.accent_cyan,
          } as React.CSSProperties
        }
        className="min-h-screen"
      >
        <SideNav
          name={profile?.name ?? null}
          isAdmin={!!profile?.is_admin}
          orgName={org.org_name}
          notifications={notifications}
        />
        <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
        <FloatingChat />
      </div>
    </ToastProvider>
  );
}
