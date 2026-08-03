"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/UndoToast";
import { daysSince } from "@/lib/utils";
import type { Vault, VaultEntry } from "@/lib/types";

export default function VaultEditor({ userId, vault }: { userId: string; vault: Vault }) {
  const [draft, setDraft] = useState(vault);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const { showUndo } = useToast();

  const stale = daysSince(vault.updated_at);
  const showReminder = stale !== null && stale >= 28;

  async function save() {
    setSaving(true);
    const supabase = createClient();
    const previous = vault;
    try {
      await supabase.from("vault_versions").insert({ user_id: userId, snapshot: previous, reason: "pre-edit snapshot" });
      const { data } = await supabase
        .from("vaults")
        .update({ ...draft, updated_at: new Date().toISOString() })
        .eq("user_id", userId)
        .select()
        .single();
      if (data) {
        setDraft(data as Vault);
        setEditing(false);
        showUndo("Vault updated", async () => {
          await supabase.from("vaults").update({ ...previous }).eq("user_id", userId);
          setDraft(previous);
        });
      }
    } finally {
      setSaving(false);
    }
  }

  function updateEntries(key: "current_roles" | "professional_experience", index: number, entry: VaultEntry) {
    setDraft((d) => ({ ...d, [key]: d[key].map((e, i) => (i === index ? entry : e)) }));
  }

  return (
    <div className="space-y-4">
      {showReminder && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          Your vault hasn&apos;t been touched in {stale} days. Give it a quick review.
        </div>
      )}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <CardTitle className="mb-0">Master Experience Vault</CardTitle>
          {editing ? (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => { setDraft(vault); setEditing(false); }}>
                Cancel
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
        </div>

        <div className="space-y-5 text-sm">
          <Section title="Education">
            {editing ? (
              <textarea
                value={draft.education ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, education: e.target.value }))}
                className="input h-16"
              />
            ) : (
              <p className="text-gray-300 whitespace-pre-wrap">{vault.education || "—"}</p>
            )}
          </Section>

          <EntrySection
            title="Current Roles"
            entries={draft.current_roles}
            editing={editing}
            onChange={(i, e) => updateEntries("current_roles", i, e)}
          />
          <EntrySection
            title="Professional Experience"
            entries={draft.professional_experience}
            editing={editing}
            onChange={(i, e) => updateEntries("professional_experience", i, e)}
          />

          <Section title="Leadership">
            {editing ? (
              <textarea
                value={draft.leadership ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, leadership: e.target.value }))}
                className="input h-16"
              />
            ) : (
              <p className="text-gray-300 whitespace-pre-wrap">{vault.leadership || "—"}</p>
            )}
          </Section>
          <Section title="Skills">
            {editing ? (
              <input
                value={draft.skills ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, skills: e.target.value }))}
                className="input"
              />
            ) : (
              <p className="text-gray-300">{vault.skills || "—"}</p>
            )}
          </Section>
          <Section title="Languages">
            {editing ? (
              <input
                value={draft.languages ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, languages: e.target.value }))}
                className="input"
              />
            ) : (
              <p className="text-gray-300">{vault.languages || "—"}</p>
            )}
          </Section>
          <Section title="Personal Background">
            {editing ? (
              <textarea
                value={draft.personal_background ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, personal_background: e.target.value }))}
                className="input h-16"
              />
            ) : (
              <p className="text-gray-300 whitespace-pre-wrap">{vault.personal_background || "Not provided."}</p>
            )}
          </Section>
        </div>
      </Card>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">{title}</p>
      {children}
    </div>
  );
}

function EntrySection({
  title,
  entries,
  editing,
  onChange,
}: {
  title: string;
  entries: VaultEntry[];
  editing: boolean;
  onChange: (index: number, entry: VaultEntry) => void;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">{title}</p>
      <div className="space-y-2">
        {entries.length === 0 && <p className="text-gray-500 text-xs">None added yet.</p>}
        {entries.map((entry, i) =>
          editing ? (
            <div key={i} className="rounded-lg border border-white/10 p-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={entry.title}
                  onChange={(e) => onChange(i, { ...entry, title: e.target.value })}
                  className="input"
                  placeholder="Title"
                />
                <input
                  value={entry.org}
                  onChange={(e) => onChange(i, { ...entry, org: e.target.value })}
                  className="input"
                  placeholder="Organization"
                />
                <input
                  value={entry.dates}
                  onChange={(e) => onChange(i, { ...entry, dates: e.target.value })}
                  className="input"
                  placeholder="Dates"
                />
              </div>
              <textarea
                value={entry.bullets.join("\n")}
                onChange={(e) => onChange(i, { ...entry, bullets: e.target.value.split("\n") })}
                className="input h-16"
              />
            </div>
          ) : (
            <div key={i} className="text-gray-300">
              <p className="font-medium">
                {entry.title} <span className="text-gray-500">— {entry.org}</span>{" "}
                <span className="text-gray-600 text-xs">{entry.dates}</span>
              </p>
              <ul className="list-disc list-inside text-xs text-gray-400">
                {entry.bullets.filter(Boolean).map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            </div>
          )
        )}
      </div>
    </div>
  );
}
