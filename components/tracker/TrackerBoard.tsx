"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/UndoToast";
import { downloadCsv } from "@/lib/utils";
import JobFormModal, { JobFormValues } from "./JobFormModal";
import FinalizeChecklistModal from "./FinalizeChecklistModal";
import JobRow from "./JobRow";
import KanbanBoard from "./KanbanBoard";
import type { Contact, Job } from "@/lib/types";

export default function TrackerBoard({
  userId,
  initialJobs,
  initialContacts,
}: {
  userId: string;
  initialJobs: Job[];
  initialContacts: Contact[];
}) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [finalizeJob, setFinalizeJob] = useState<Job | null>(null);
  const [pendingStatus, setPendingStatus] = useState<Job["status"] | null>(null);
  const { showUndo } = useToast();

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      if (search && !`${j.company} ${j.role}`.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusFilter && j.status !== statusFilter) return false;
      if (priorityFilter && j.priority !== priorityFilter) return false;
      if (tagFilter && j.tag !== tagFilter) return false;
      return true;
    });
  }, [jobs, search, statusFilter, priorityFilter, tagFilter]);

  async function saveJob(values: JobFormValues, jobId?: string) {
    const supabase = createClient();
    const payload = {
      ...values,
      tag: values.tag || null,
      deadline_date: values.deadline_date || null,
      interview_date: values.interview_date || null,
      user_id: userId,
    };
    if (jobId) {
      const { data } = await supabase.from("jobs").update(payload).eq("id", jobId).select().single();
      if (data) setJobs((js) => js.map((j) => (j.id === jobId ? (data as Job) : j)));
    } else {
      const { data } = await supabase.from("jobs").insert(payload).select().single();
      if (data) {
        setJobs((js) => [data as Job, ...js]);
        await supabase.from("job_status_history").insert({ job_id: data.id, status: data.status });
      }
    }
  }

  async function deleteJob(job: Job) {
    const supabase = createClient();
    setJobs((js) => js.filter((j) => j.id !== job.id));
    await supabase.from("jobs").delete().eq("id", job.id);
    showUndo(`${job.company} deleted`, async () => {
      const { data } = await supabase
        .from("jobs")
        .insert({ ...job })
        .select()
        .single();
      if (data) setJobs((js) => [data as Job, ...js]);
    });
  }

  function requestStatusChange(job: Job, status: Job["status"]) {
    if (status === "Applied" && job.status !== "Applied") {
      setFinalizeJob(job);
      setPendingStatus(status);
      return;
    }
    applyStatusChange(job, status);
  }

  async function applyStatusChange(job: Job, status: Job["status"]) {
    const supabase = createClient();
    const updates: Partial<Job> = { status };
    if (status === "Applied" && !job.date_applied) {
      updates.date_applied = new Date().toISOString().slice(0, 10);
    }
    const { data } = await supabase.from("jobs").update(updates).eq("id", job.id).select().single();
    if (data) {
      setJobs((js) => js.map((j) => (j.id === job.id ? (data as Job) : j)));
      await supabase.from("job_status_history").insert({ job_id: job.id, status });
    }
  }

  function exportCsv() {
    downloadCsv(
      "tracker.csv",
      filtered.map((j) => ({
        company: j.company,
        role: j.role,
        location: j.location,
        status: j.status,
        priority: j.priority,
        tag: j.tag,
        date_applied: j.date_applied,
        deadline_date: j.deadline_date,
        link: j.link,
      }))
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          placeholder="Search company or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input !w-56"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input !w-40">
          <option value="">All statuses</option>
          {["Wishlist", "Applied", "Phone Screen", "Interview", "Offer", "Rejected", "Withdrawn"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="input !w-32">
          <option value="">All priorities</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className="input !w-32">
          <option value="">All tags</option>
          <option>Reach</option>
          <option>Target</option>
          <option>Safety</option>
        </select>
        <div className="flex-1" />
        <Button variant="ghost" onClick={() => setView(view === "table" ? "kanban" : "table")}>
          {view === "table" ? "Kanban view" : "Table view"}
        </Button>
        <Button variant="ghost" onClick={exportCsv}>
          Export CSV
        </Button>
        <Button
          onClick={() => {
            setEditingJob(null);
            setFormOpen(true);
          }}
        >
          Add Job
        </Button>
      </div>

      {view === "table" ? (
        <div className="glass rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="text-left text-xs text-gray-500 uppercase tracking-wide">
                <th className="py-2 px-3">Company</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Location</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Priority</th>
                <th className="py-2 px-3">Tag</th>
                <th className="py-2 px-3">Deadline</th>
                <th className="py-2 px-3">Applied</th>
                <th className="py-2 px-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((job) => (
                <JobRow
                  key={job.id}
                  job={job}
                  userId={userId}
                  contacts={contacts.filter((c) => c.job_id === job.id)}
                  onEdit={() => {
                    setEditingJob(job);
                    setFormOpen(true);
                  }}
                  onDelete={() => deleteJob(job)}
                  onStatusChange={(status) => requestStatusChange(job, status)}
                />
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center text-gray-500 text-sm py-8">
                    No jobs match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <KanbanBoard
          jobs={filtered}
          onStatusChange={requestStatusChange}
          onSelect={(job) => {
            setEditingJob(job);
            setFormOpen(true);
          }}
        />
      )}

      <JobFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={
          editingJob
            ? {
                company: editingJob.company,
                role: editingJob.role,
                location: editingJob.location ?? "",
                link: editingJob.link ?? "",
                status: editingJob.status,
                priority: editingJob.priority,
                deadline_date: editingJob.deadline_date ?? "",
                interview_date: editingJob.interview_date ?? "",
                contact_name: editingJob.contact_name ?? "",
                contact_email: editingJob.contact_email ?? "",
                notes: editingJob.notes ?? "",
                pdf_link: editingJob.pdf_link ?? "",
                tag: editingJob.tag ?? "",
              }
            : undefined
        }
        onSave={(values) => saveJob(values, editingJob?.id)}
      />

      {finalizeJob && (
        <FinalizeChecklistModal
          open={!!finalizeJob}
          companyRole={`${finalizeJob.company} — ${finalizeJob.role}`}
          onClose={() => setFinalizeJob(null)}
          onConfirm={() => {
            if (pendingStatus) applyStatusChange(finalizeJob, pendingStatus);
            setFinalizeJob(null);
            setPendingStatus(null);
          }}
        />
      )}
    </div>
  );
}
