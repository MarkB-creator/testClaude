"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { Job } from "@/lib/types";

type TabKey = "resume" | "cover_letter" | "interview_prep" | "why_company" | "fit_ats";
const TABS: { key: TabKey; label: string }[] = [
  { key: "resume", label: "Resume" },
  { key: "cover_letter", label: "Cover Letter" },
  { key: "interview_prep", label: "Interview Prep" },
  { key: "why_company", label: "Why This Company" },
  { key: "fit_ats", label: "Fit Score & ATS" },
];

export default function Generator({ jobs }: { jobs: Job[] }) {
  const [jobId, setJobId] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const [bundle, setBundle] = useState<any>(null);
  const [tab, setTab] = useState<TabKey>("resume");
  const [editableText, setEditableText] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("generate-documents", {
        body: jobId ? { job_id: jobId, job_description: jd || undefined } : { company, role, job_description: jd || undefined },
      });
      if (error) throw error;
      setBundle(data.bundle);
      setEditableText({
        cover_letter: data.bundle.cover_letter,
        why_company: data.bundle.why_this_company,
      });
      setTab("resume");
    } catch (err: any) {
      setError(err?.message ?? "Generation failed. Check that your vault is complete.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle>Generate Documents</CardTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <label className="block sm:col-span-2">
            <span className="text-xs text-gray-400">Select from Tracker</span>
            <select
              value={jobId}
              onChange={(e) => {
                setJobId(e.target.value);
                const j = jobs.find((j) => j.id === e.target.value);
                if (j) {
                  setCompany(j.company);
                  setRole(j.role);
                }
              }}
              className="input mt-1"
            >
              <option value="">— Or fill in manually below —</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.company} — {j.role}
                </option>
              ))}
            </select>
          </label>
          {!jobId && (
            <>
              <label className="block">
                <span className="text-xs text-gray-400">Company</span>
                <input value={company} onChange={(e) => setCompany(e.target.value)} className="input mt-1" />
              </label>
              <label className="block">
                <span className="text-xs text-gray-400">Role</span>
                <input value={role} onChange={(e) => setRole(e.target.value)} className="input mt-1" />
              </label>
            </>
          )}
          <label className="block sm:col-span-2">
            <span className="text-xs text-gray-400">Paste job description (optional, improves relevance)</span>
            <textarea value={jd} onChange={(e) => setJd(e.target.value)} className="input h-24 mt-1" />
          </label>
        </div>
        {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
        <Button onClick={generate} disabled={loading || (!jobId && (!company || !role))} className="mt-3">
          {loading ? "Generating…" : "Generate"}
        </Button>
      </Card>

      {bundle && (
        <Card>
          <div className="flex gap-1 flex-wrap mb-4 border-b border-white/5 pb-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs transition ${
                  tab === t.key ? "bg-accent-violet/25 text-white" : "text-gray-400 hover:text-gray-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "resume" && (
            <div className="text-sm space-y-3">
              <p className="text-gray-300 italic">{bundle.resume?.summary}</p>
              {bundle.resume?.sections?.map((s: any) => (
                <div key={s.heading}>
                  <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">{s.heading}</p>
                  <ul className="list-disc list-inside text-gray-300 space-y-0.5">
                    {s.items.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {tab === "cover_letter" && (
            <textarea
              value={editableText.cover_letter ?? ""}
              onChange={(e) => setEditableText((t) => ({ ...t, cover_letter: e.target.value }))}
              className="input h-80 text-sm leading-relaxed"
            />
          )}

          {tab === "interview_prep" && (
            <div className="space-y-4 text-sm">
              {bundle.interview_prep?.map((q: any, i: number) => (
                <div key={i} className="rounded-lg border border-white/10 p-3">
                  <p className="font-medium text-gray-100 mb-2">{q.question}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
                    <p>
                      <span className="text-gray-500">Situation:</span> {q.star_framework?.situation}
                    </p>
                    <p>
                      <span className="text-gray-500">Task:</span> {q.star_framework?.task}
                    </p>
                    <p>
                      <span className="text-gray-500">Action:</span> {q.star_framework?.action}
                    </p>
                    <p>
                      <span className="text-gray-500">Result:</span> {q.star_framework?.result}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "why_company" && (
            <textarea
              value={editableText.why_company ?? ""}
              onChange={(e) => setEditableText((t) => ({ ...t, why_company: e.target.value }))}
              className="input h-48 text-sm leading-relaxed"
            />
          )}

          {tab === "fit_ats" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-xs uppercase tracking-wide text-gray-500">Fit Score</p>
                  <Badge color="violet">{bundle.fit_score?.score}%</Badge>
                </div>
                <p className="text-xs text-gray-400 mb-2">{bundle.fit_score?.year_in_school_context}</p>
                <p className="text-xs text-gray-500 mb-1">Working for you</p>
                <ul className="list-disc list-inside text-emerald-300 text-xs mb-2">
                  {bundle.fit_score?.working_for?.map((x: string, i: number) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
                <p className="text-xs text-gray-500 mb-1">Working against you</p>
                <ul className="list-disc list-inside text-red-300 text-xs">
                  {bundle.fit_score?.working_against?.map((x: string, i: number) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-xs uppercase tracking-wide text-gray-500">ATS Match</p>
                  <Badge color="cyan">{bundle.ats?.score}%</Badge>
                </div>
                <p className="text-xs text-gray-500 mb-1">Matched keywords</p>
                <div className="flex flex-wrap gap-1 mb-2">
                  {bundle.ats?.matched_keywords?.map((k: string) => (
                    <Badge key={k} color="green">
                      {k}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mb-1">Missed keywords</p>
                <div className="flex flex-wrap gap-1">
                  {bundle.ats?.missed_keywords?.map((k: string) => (
                    <Badge key={k} color="red">
                      {k}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
