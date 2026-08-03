"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { Goals } from "@/lib/types";

export default function GoalsPanel({
  userId,
  goals,
  gradYear,
}: {
  userId: string;
  goals: Goals | null;
  gradYear: string | null;
}) {
  const [draft, setDraft] = useState<Goals>(
    goals ?? {
      user_id: userId,
      target_city: "",
      target_role: "",
      target_industry: "",
      target_salary: "",
      notes: "",
    }
  );
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase.from("goals").upsert({ ...draft, user_id: userId, updated_at: new Date().toISOString() });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardTitle>Goals</CardTitle>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-3">
        <Field label="Target City">
          <input
            value={draft.target_city ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, target_city: e.target.value }))}
            className="input"
          />
        </Field>
        <Field label="Target Role">
          <input
            value={draft.target_role ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, target_role: e.target.value }))}
            className="input"
          />
        </Field>
        <Field label="Target Industry">
          <input
            value={draft.target_industry ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, target_industry: e.target.value }))}
            className="input"
          />
        </Field>
        <Field label="Target Salary">
          <input
            value={draft.target_salary ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, target_salary: e.target.value }))}
            className="input"
          />
        </Field>
        <Field label="Graduation">
          <input value={gradYear ?? ""} disabled className="input opacity-60" />
        </Field>
      </div>
      <Button onClick={save} disabled={saving}>
        {saving ? "Saving…" : "Save Goals"}
      </Button>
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
