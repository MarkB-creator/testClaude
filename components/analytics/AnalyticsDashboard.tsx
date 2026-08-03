"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Card, CardTitle } from "@/components/ui/Card";
import { formatDate } from "@/lib/utils";
import type { Job, JobStatusHistoryRow } from "@/lib/types";

const STAGES: Job["status"][] = ["Wishlist", "Applied", "Phone Screen", "Interview", "Offer"];

export default function AnalyticsDashboard({
  jobs,
  history,
}: {
  jobs: Job[];
  history: JobStatusHistoryRow[];
}) {
  const highestStageIndex = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of jobs) {
      const jobHistory = history.filter((h) => h.job_id === j.id);
      const indices = jobHistory
        .map((h) => STAGES.indexOf(h.status as Job["status"]))
        .filter((i) => i >= 0);
      if (STAGES.includes(j.status)) indices.push(STAGES.indexOf(j.status));
      map.set(j.id, indices.length ? Math.max(...indices) : -1);
    }
    return map;
  }, [jobs, history]);

  function reachedStage(job: Job, stage: Job["status"]) {
    const idx = highestStageIndex.get(job.id) ?? -1;
    return idx >= STAGES.indexOf(stage);
  }

  const funnel = useMemo(
    () =>
      STAGES.map((stage) => ({
        stage,
        count: jobs.filter((j) => reachedStage(j, stage)).length,
      })),
    [jobs, highestStageIndex]
  );

  const applied = jobs.filter((j) => reachedStage(j, "Applied")).length;
  const responded = jobs.filter((j) => reachedStage(j, "Phone Screen")).length;
  const interviewed = jobs.filter((j) => reachedStage(j, "Interview")).length;
  const offers = jobs.filter((j) => j.status === "Offer").length;
  const rejections = jobs.filter((j) => j.status === "Rejected");

  const responseRate = applied ? Math.round((responded / applied) * 100) : 0;
  const interviewConversion = responded ? Math.round((interviewed / responded) * 100) : 0;
  const offerRate = interviewed ? Math.round((offers / interviewed) * 100) : 0;

  const velocities = jobs
    .filter((j) => j.date_applied)
    .map((j) => {
      const appliedEvent = history.find((h) => h.job_id === j.id && h.status === "Applied");
      if (!appliedEvent) return null;
      const nextEvent = history
        .filter((h) => h.job_id === j.id && new Date(h.changed_at) > new Date(appliedEvent.changed_at))
        .sort((a, b) => new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime())[0];
      if (!nextEvent) return null;
      return (new Date(nextEvent.changed_at).getTime() - new Date(appliedEvent.changed_at).getTime()) / 86400000;
    })
    .filter((v): v is number => v !== null);
  const avgVelocity = velocities.length ? Math.round(velocities.reduce((a, b) => a + b, 0) / velocities.length) : null;

  const rejectionPattern = useMemo(() => {
    if (rejections.length < 3) return null;
    const byTag: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    let rejectedBeforeInterview = 0;
    for (const j of rejections) {
      if (j.tag) byTag[j.tag] = (byTag[j.tag] ?? 0) + 1;
      byPriority[j.priority] = (byPriority[j.priority] ?? 0) + 1;
      if (!reachedStage(j, "Interview")) rejectedBeforeInterview++;
    }
    const topTag = Object.entries(byTag).sort((a, b) => b[1] - a[1])[0];
    const preInterviewShare = Math.round((rejectedBeforeInterview / rejections.length) * 100);
    return { topTag, preInterviewShare, total: rejections.length };
  }, [rejections]);

  const activityLog = useMemo(
    () =>
      [...history]
        .sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime())
        .slice(0, 25)
        .map((h) => {
          const job = jobs.find((j) => j.id === h.job_id);
          return { ...h, jobLabel: job ? `${job.company} — ${job.role}` : "Unknown job" };
        }),
    [history, jobs]
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle>Application Funnel</CardTitle>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnel}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="stage" tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,0.1)" }} />
              <Bar dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Response Rate" value={`${responseRate}%`} />
        <StatCard label="Interview Conversion" value={`${interviewConversion}%`} />
        <StatCard label="Offer Rate" value={`${offerRate}%`} />
        <StatCard label="Avg. Velocity" value={avgVelocity !== null ? `${avgVelocity}d` : "—"} />
      </div>

      <Card>
        <CardTitle>Status Breakdown</CardTitle>
        <div className="space-y-2">
          {STAGES.concat(["Rejected", "Withdrawn"]).map((status) => {
            const count = jobs.filter((j) => j.status === status).length;
            const pct = jobs.length ? Math.round((count / jobs.length) * 100) : 0;
            return (
              <div key={status}>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{status}</span>
                  <span>
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full bg-accent-indigo/70" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {rejectionPattern && (
        <Card>
          <CardTitle>Rejection Pattern Analysis</CardTitle>
          <p className="text-sm text-gray-300">
            {rejectionPattern.preInterviewShare}% of your {rejectionPattern.total} rejections happened before
            reaching an interview.
            {rejectionPattern.topTag &&
              ` Most concentrated in ${rejectionPattern.topTag[0]}-tagged roles (${rejectionPattern.topTag[1]}).`}
          </p>
        </Card>
      )}

      <Card>
        <CardTitle>Personal Brand Snapshot</CardTitle>
        <p className="text-sm text-gray-300">
          {jobs.length} tracked applications, {offers} offer{offers === 1 ? "" : "s"}, {interviewed} interview
          stage{interviewed === 1 ? "" : "s"} reached. {responseRate >= 40 ? "Strong response rate — your targeting is working." : responseRate > 0 ? "Response rate has room to grow — consider tighter targeting or a stronger cover letter hook." : "No responses tracked yet."}
        </p>
      </Card>

      <Card>
        <CardTitle>Activity Log</CardTitle>
        <div className="space-y-1 max-h-72 overflow-y-auto text-xs">
          {activityLog.map((h) => (
            <div key={h.id} className="flex justify-between text-gray-400 border-b border-white/5 py-1">
              <span>
                {h.jobLabel} → <span className="text-gray-200">{h.status}</span>
              </span>
              <span>{formatDate(h.changed_at)}</span>
            </div>
          ))}
          {activityLog.length === 0 && <p className="text-gray-500">No activity yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="text-center">
      <p className="text-2xl font-semibold text-gray-100">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </Card>
  );
}
