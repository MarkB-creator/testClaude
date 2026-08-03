"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import type { Job, PersonalRadarMatch, Profile } from "@/lib/types";

export default function ImmediatePriorityPanel({
  userId,
  profile,
  matches,
  trackedJobs,
}: {
  userId: string;
  profile: Profile;
  matches: PersonalRadarMatch[];
  trackedJobs: Job[];
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(profile.immediate_priority ?? "");
  const [saving, setSaving] = useState(false);
  const [current, setCurrent] = useState(profile.immediate_priority ?? "");

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from("profiles")
        .update({ immediate_priority: value, immediate_priority_set_at: new Date().toISOString() })
        .eq("user_id", userId);
      setCurrent(value);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  const relevantJobs = trackedJobs.filter((j) => j.source_radar_id);

  return (
    <Card>
      <div className="flex items-center justify-between mb-2">
        <CardTitle className="mb-0">Immediate Priority</CardTitle>
        {!editing && (
          <Button variant="ghost" onClick={() => { setValue(current); setEditing(true); }}>
            Edit
          </Button>
        )}
      </div>
      {editing ? (
        <div className="space-y-2">
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Role type + location + rough timeframe"
            className="input h-20"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      ) : current ? (
        <>
          <p className="text-sm text-gray-100 mb-3">{current}</p>
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">Radar Priority Matches</p>
          <div className="space-y-1 mb-3">
            {matches
              .filter((m) => m.priority_match)
              .slice(0, 8)
              .map((m) => (
                <div key={m.id} className="flex justify-between text-xs text-gray-400">
                  <span>
                    {m.org_radar_cache?.role} at {m.org_radar_cache?.company}
                  </span>
                  {m.urgent && <Badge color="red">Urgent</Badge>}
                </div>
              ))}
            {matches.filter((m) => m.priority_match).length === 0 && (
              <p className="text-xs text-gray-600">No Radar matches tagged to this priority yet.</p>
            )}
          </div>
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">Tracker Status Tied to Priority</p>
          <div className="space-y-1">
            {relevantJobs.map((j) => (
              <div key={j.id} className="flex justify-between text-xs text-gray-400">
                <span>
                  {j.company} — {j.role}
                </span>
                <span>
                  {j.status} · {formatDate(j.updated_at)}
                </span>
              </div>
            ))}
            {relevantJobs.length === 0 && <p className="text-xs text-gray-600">Nothing tracked from Radar yet.</p>}
          </div>
        </>
      ) : (
        <p className="text-sm text-gray-500">No immediate priority set yet.</p>
      )}
    </Card>
  );
}
