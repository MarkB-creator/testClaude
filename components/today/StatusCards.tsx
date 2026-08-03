import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { deadlineColor, formatDate, daysSince } from "@/lib/utils";
import type { Job, Vault } from "@/lib/types";

export function NextDeadlineCard({ jobs }: { jobs: Job[] }) {
  const upcoming = jobs
    .filter((j) => j.deadline_date && !["Rejected", "Withdrawn", "Offer"].includes(j.status))
    .sort((a, b) => new Date(a.deadline_date!).getTime() - new Date(b.deadline_date!).getTime())[0];

  return (
    <Card>
      <CardTitle>Next Deadline</CardTitle>
      {upcoming ? (
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-100">
              {upcoming.company} — {upcoming.role}
            </p>
            <p className="text-xs text-gray-500">{formatDate(upcoming.deadline_date)}</p>
          </div>
          <Badge color={deadlineColor(upcoming.deadline_date)}>
            {formatDate(upcoming.deadline_date)}
          </Badge>
        </div>
      ) : (
        <p className="text-sm text-gray-500">No upcoming deadlines.</p>
      )}
    </Card>
  );
}

export function LastAppliedCard({ jobs }: { jobs: Job[] }) {
  const applied = jobs
    .filter((j) => j.date_applied)
    .sort((a, b) => new Date(b.date_applied!).getTime() - new Date(a.date_applied!).getTime())[0];

  return (
    <Card>
      <CardTitle>Last Application Submitted</CardTitle>
      {applied ? (
        <div>
          <p className="text-sm font-medium text-gray-100">
            {applied.company} — {applied.role}
          </p>
          <p className="text-xs text-gray-500">{formatDate(applied.date_applied)}</p>
        </div>
      ) : (
        <p className="text-sm text-gray-500">No applications submitted yet.</p>
      )}
    </Card>
  );
}

export function VaultStatusCard({ vault }: { vault: Vault | null }) {
  const stale = vault ? daysSince(vault.updated_at) : null;
  return (
    <Card>
      <CardTitle>Vault Status</CardTitle>
      {!vault || vault.is_empty ? (
        <p className="text-sm text-amber-300">Vault is empty — complete intake in Documents.</p>
      ) : (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-200">Last updated {stale} day{stale === 1 ? "" : "s"} ago</p>
          {stale !== null && stale >= 28 && <Badge color="amber">Time to review</Badge>}
        </div>
      )}
    </Card>
  );
}
