"use client";

import { Badge } from "@/components/ui/Badge";
import { deadlineColor, formatDate } from "@/lib/utils";
import type { Job } from "@/lib/types";

const STAGES: Job["status"][] = [
  "Wishlist",
  "Applied",
  "Phone Screen",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

export default function KanbanBoard({
  jobs,
  onStatusChange,
  onSelect,
}: {
  jobs: Job[];
  onStatusChange: (job: Job, status: Job["status"]) => void;
  onSelect: (job: Job) => void;
}) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {STAGES.map((stage) => {
        const stageJobs = jobs.filter((j) => j.status === stage);
        return (
          <div key={stage} className="glass rounded-2xl p-3 min-w-[240px] flex-shrink-0">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs uppercase tracking-wide text-gray-400">{stage}</h4>
              <span className="text-xs text-gray-500">{stageJobs.length}</span>
            </div>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {stageJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => onSelect(job)}
                  className="rounded-xl bg-white/5 hover:bg-white/10 p-3 cursor-pointer transition"
                >
                  <p className="text-sm font-medium text-gray-100">{job.company}</p>
                  <p className="text-xs text-gray-400">{job.role}</p>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    <Badge color={job.priority === "High" ? "red" : job.priority === "Medium" ? "amber" : "gray"}>
                      {job.priority}
                    </Badge>
                    {job.deadline_date && (
                      <Badge color={deadlineColor(job.deadline_date)}>{formatDate(job.deadline_date)}</Badge>
                    )}
                  </div>
                  <select
                    value={job.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onStatusChange(job, e.target.value as Job["status"])}
                    className="mt-2 w-full bg-black/30 border border-white/10 rounded-lg text-xs px-2 py-1"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
