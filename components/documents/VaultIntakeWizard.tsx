"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { VaultEntry } from "@/lib/types";

type Step = "choose" | "paste" | "manual" | "review";

interface DraftVault {
  education: string;
  current_roles: VaultEntry[];
  professional_experience: VaultEntry[];
  leadership: string;
  skills: string;
  languages: string;
  personal_background: string;
}

const emptyEntry: VaultEntry = { title: "", org: "", dates: "", bullets: [""] };

export default function VaultIntakeWizard({
  userId,
  prefill,
  onSaved,
}: {
  userId: string;
  prefill: Partial<DraftVault>;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<Step>("choose");
  const [pasteText, setPasteText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [draft, setDraft] = useState<DraftVault>({
    education: prefill.education ?? "",
    current_roles: prefill.current_roles?.length ? prefill.current_roles : [emptyEntry],
    professional_experience: prefill.professional_experience?.length
      ? prefill.professional_experience
      : [emptyEntry],
    leadership: prefill.leadership ?? "",
    skills: prefill.skills ?? "",
    languages: prefill.languages ?? "",
    personal_background: prefill.personal_background ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function parseResume() {
    setParsing(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("parse-vault", {
        body: { raw_text: pasteText },
      });
      if (error) throw error;
      const p = data.parsed;
      setDraft((d) => ({
        ...d,
        education: p.education || d.education,
        current_roles: p.current_roles?.length ? p.current_roles.map(withBullets) : d.current_roles,
        professional_experience: p.professional_experience?.length
          ? p.professional_experience.map(withBullets)
          : d.professional_experience,
        skills: p.skills || d.skills,
        languages: p.languages || d.languages,
        leadership: p.leadership || d.leadership,
      }));
      setStep("review");
    } catch {
      alert("Couldn't parse that text. Try the manual path instead.");
    } finally {
      setParsing(false);
    }
  }

  function withBullets(e: any): VaultEntry {
    return { title: e.title ?? "", org: e.org ?? "", dates: e.dates ?? "", bullets: e.bullets?.length ? e.bullets : [""] };
  }

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from("vaults")
        .update({ ...draft, is_empty: false, updated_at: new Date().toISOString() })
        .eq("user_id", userId);
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  function updateEntries(key: "current_roles" | "professional_experience", index: number, entry: VaultEntry) {
    setDraft((d) => ({ ...d, [key]: d[key].map((e, i) => (i === index ? entry : e)) }));
  }

  function addEntry(key: "current_roles" | "professional_experience") {
    setDraft((d) => ({ ...d, [key]: [...d[key], { ...emptyEntry, bullets: [""] }] }));
  }

  if (step === "choose") {
    return (
      <Card>
        <CardTitle>Set up your Vault</CardTitle>
        <p className="text-sm text-gray-400 mb-4">
          Your vault is the single source of truth every generated document pulls from. Choose how to
          start — nothing is invented that you don&apos;t provide.
        </p>
        <div className="flex gap-3">
          <Button onClick={() => setStep("paste")}>Paste resume / LinkedIn</Button>
          <Button variant="ghost" onClick={() => setStep("review")}>
            Fill in manually
          </Button>
        </div>
      </Card>
    );
  }

  if (step === "paste") {
    return (
      <Card>
        <CardTitle>Paste your resume or LinkedIn export</CardTitle>
        <textarea
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="Paste plain text here…"
          className="input h-64 mb-3"
        />
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setStep("choose")}>
            Back
          </Button>
          <Button onClick={parseResume} disabled={parsing || !pasteText.trim()}>
            {parsing ? "Parsing…" : "Parse"}
          </Button>
        </div>
      </Card>
    );
  }

  // review / manual
  return (
    <Card>
      <CardTitle>Review your Vault</CardTitle>
      <p className="text-xs text-gray-500 mb-4">
        Edit anything below before saving. Empty sections are fine — you can fill them in later.
      </p>
      <div className="space-y-5 text-sm">
        <Field label="Education">
          <textarea
            value={draft.education}
            onChange={(e) => setDraft((d) => ({ ...d, education: e.target.value }))}
            className="input h-16"
          />
        </Field>

        <EntryListEditor
          label="Current Roles"
          entries={draft.current_roles}
          onChange={(i, e) => updateEntries("current_roles", i, e)}
          onAdd={() => addEntry("current_roles")}
        />
        <EntryListEditor
          label="Professional Experience"
          entries={draft.professional_experience}
          onChange={(i, e) => updateEntries("professional_experience", i, e)}
          onAdd={() => addEntry("professional_experience")}
        />

        <Field label="Leadership">
          <textarea
            value={draft.leadership}
            onChange={(e) => setDraft((d) => ({ ...d, leadership: e.target.value }))}
            className="input h-16"
          />
        </Field>
        <Field label="Skills">
          <input
            value={draft.skills}
            onChange={(e) => setDraft((d) => ({ ...d, skills: e.target.value }))}
            className="input"
          />
        </Field>
        <Field label="Languages">
          <input
            value={draft.languages}
            onChange={(e) => setDraft((d) => ({ ...d, languages: e.target.value }))}
            className="input"
          />
        </Field>
        <Field label="Personal background (optional, opt-in only)">
          <textarea
            value={draft.personal_background}
            onChange={(e) => setDraft((d) => ({ ...d, personal_background: e.target.value }))}
            className="input h-16"
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={() => setStep("choose")}>
          Start over
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save Vault"}
        </Button>
      </div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-gray-400">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function EntryListEditor({
  label,
  entries,
  onChange,
  onAdd,
}: {
  label: string;
  entries: VaultEntry[];
  onChange: (index: number, entry: VaultEntry) => void;
  onAdd: () => void;
}) {
  return (
    <div>
      <span className="text-xs text-gray-400">{label}</span>
      <div className="space-y-3 mt-1">
        {entries.map((entry, i) => (
          <div key={i} className="rounded-lg border border-white/10 p-3 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                placeholder="Title"
                value={entry.title}
                onChange={(e) => onChange(i, { ...entry, title: e.target.value })}
                className="input"
              />
              <input
                placeholder="Organization"
                value={entry.org}
                onChange={(e) => onChange(i, { ...entry, org: e.target.value })}
                className="input"
              />
              <input
                placeholder="Dates"
                value={entry.dates}
                onChange={(e) => onChange(i, { ...entry, dates: e.target.value })}
                className="input"
              />
            </div>
            <textarea
              placeholder="One bullet per line"
              value={entry.bullets.join("\n")}
              onChange={(e) => onChange(i, { ...entry, bullets: e.target.value.split("\n") })}
              className="input h-16"
            />
          </div>
        ))}
      </div>
      <button onClick={onAdd} className="text-xs text-accent-cyan mt-2">
        + Add another
      </button>
    </div>
  );
}
