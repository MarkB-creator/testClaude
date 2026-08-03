"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import ContactForm from "@/components/network/ContactForm";
import { deadlineColor, formatDate } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Contact, Job, JobStatusHistoryRow } from "@/lib/types";

const STATUSES: Job["status"][] = [
  "Wishlist",
  "Applied",
  "Phone Screen",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

export default function JobRow({
  job,
  userId,
  contacts,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  job: Job;
  userId: string;
  contacts: Contact[];
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: Job["status"]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [history, setHistory] = useState<JobStatusHistoryRow[] | null>(null);
  const [jobContacts, setJobContacts] = useState<Contact[]>(contacts);

  async function loadHistory() {
    if (history) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("job_status_history")
      .select("*")
      .eq("job_id", job.id)
      .order("changed_at", { ascending: false });
    setHistory((data as JobStatusHistoryRow[]) ?? []);
  }

  return (
    <>
      <tr className="border-t border-white/5 hover:bg-white/[0.03] cursor-pointer" onClick={() => { setExpanded(!expanded); if (!expanded) loadHistory(); }}>
        <td className="py-2 px-3 text-sm text-gray-100">{job.company}</td>
        <td className="py-2 px-3 text-sm text-gray-300">{job.role}</td>
        <td className="py-2 px-3 text-sm text-gray-400">{job.location}</td>
        <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
          <select
            value={job.status}
            onChange={(e) => onStatusChange(e.target.value as Job["status"])}
            className="bg-black/30 border border-white/10 rounded-lg text-xs px-2 py-1"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </td>
        <td className="py-2 px-3">
          <Badge color={job.priority === "High" ? "red" : job.priority === "Medium" ? "amber" : "gray"}>
            {job.priority}
          </Badge>
        </td>
        <td className="py-2 px-3">
          {job.tag && <Badge color="cyan">{job.tag}</Badge>}
        </td>
        <td className="py-2 px-3 text-xs">
          {job.deadline_date && (
            <Badge color={deadlineColor(job.deadline_date)}>{formatDate(job.deadline_date)}</Badge>
          )}
        </td>
        <td className="py-2 px-3 text-xs text-gray-500">{formatDate(job.date_applied)}</td>
        <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
          <div className="flex gap-2">
            <button onClick={onEdit} className="text-xs text-gray-400 hover:text-white">
              Edit
            </button>
            <button onClick={onDelete} className="text-xs text-red-400 hover:text-red-300">
              Delete
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-black/20">
          <td colSpan={9} className="px-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-gray-500 uppercase tracking-wide mb-1">Notes</p>
                <p className="text-gray-300 whitespace-pre-wrap">{job.notes || "No notes."}</p>
                {job.pdf_link && (
                  <a href={job.pdf_link} target="_blank" rel="noreferrer" className="text-accent-cyan mt-2 inline-block">
                    View PDF
                  </a>
                )}
              </div>
              <div>
                <p className="text-gray-500 uppercase tracking-wide mb-1">Status History</p>
                <div className="space-y-1">
                  {(history ?? []).map((h) => (
                    <div key={h.id} className="flex justify-between text-gray-400">
                      <span>{h.status}</span>
                      <span>{formatDate(h.changed_at)}</span>
                    </div>
                  ))}
                  {history?.length === 0 && <p className="text-gray-600">No history yet.</p>}
                </div>
              </div>
              <div className="md:col-span-2">
                <p className="text-gray-500 uppercase tracking-wide mb-2">Contacts</p>
                <div className="space-y-1 mb-2">
                  {jobContacts.map((c) => (
                    <div key={c.id} className="flex justify-between text-gray-300">
                      <span>
                        {c.name} {c.title ? `— ${c.title}` : ""} {c.org ? `@ ${c.org}` : ""}
                      </span>
                      <Badge color={c.priority === "High" ? "red" : c.priority === "Medium" ? "amber" : "gray"}>
                        {c.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
                <ContactForm userId={userId} jobId={job.id} onSaved={(c) => setJobContacts((cs) => [...cs, c])} />
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
