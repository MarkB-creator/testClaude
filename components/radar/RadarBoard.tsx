"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/UndoToast";
import { daysUntil, formatDate } from "@/lib/utils";
import type { PersonalRadarMatch } from "@/lib/types";

type Filter = "All" | "Urgent" | "New" | "Priority Match" | string;

const priorityFromTier: Record<string, "High" | "Medium" | "Low"> = {
  "Tier 1": "High",
  "Tier 2": "Medium",
  "Tier 3": "Low",
};

export default function RadarBoard({
  userId,
  initialMatches,
}: {
  userId: string;
  initialMatches: PersonalRadarMatch[];
}) {
  const [matches, setMatches] = useState(initialMatches);
  const [filter, setFilter] = useState<Filter>("All");
  const [syncing, setSyncing] = useState(true);
  const [tracked, setTracked] = useState<Set<string>>(new Set());
  const { showUndo } = useToast();

  useEffect(() => {
    async function sync() {
      const supabase = createClient();
      await supabase.functions.invoke("personal-radar-sync", { body: {} });
      const { data } = await supabase
        .from("personal_radar_matches")
        .select("*, org_radar_cache(*)")
        .eq("user_id", userId)
        .order("computed_at", { ascending: false });
      if (data) setMatches(data as PersonalRadarMatch[]);
      setSyncing(false);
    }
    sync();
  }, [userId]);

  const types = useMemo(
    () =>
      Array.from(
        new Set(matches.map((m) => m.org_radar_cache?.type).filter(Boolean) as string[])
      ),
    [matches]
  );

  const filtered = matches.filter((m) => {
    if (filter === "Urgent") return m.urgent;
    if (filter === "New") return m.new_find;
    if (filter === "Priority Match") return m.priority_match;
    if (filter !== "All") return m.org_radar_cache?.type === filter;
    return true;
  });

  async function track(match: PersonalRadarMatch) {
    const entry = match.org_radar_cache;
    if (!entry) return;
    const supabase = createClient();
    const priority = match.priority_match
      ? "High"
      : priorityFromTier[entry.prestige_tier ?? ""] ?? "Medium";
    const { data } = await supabase
      .from("jobs")
      .insert({
        user_id: userId,
        company: entry.company,
        role: entry.role ?? "Role",
        location: entry.location,
        link: entry.source_url,
        status: "Wishlist",
        priority,
        deadline_date: entry.deadline,
        source_radar_id: entry.id,
      })
      .select()
      .single();
    if (data) {
      await supabase.from("job_status_history").insert({ job_id: data.id, status: "Wishlist" });
      setTracked((t) => new Set(t).add(match.id));
      showUndo(`${entry.company} added to your tracker`);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["All", "Urgent", "New", "Priority Match", ...types] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs border transition ${
              filter === f
                ? "bg-accent-violet/30 border-accent-violet/50 text-white"
                : "border-white/10 text-gray-400 hover:text-gray-200"
            }`}
          >
            {f}
          </button>
        ))}
        {syncing && <span className="text-xs text-gray-500 self-center">Syncing…</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => {
          const entry = m.org_radar_cache;
          if (!entry) return null;
          const until = daysUntil(entry.deadline);
          return (
            <Card key={m.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-100">{entry.company}</p>
                  <p className="text-xs text-gray-400">{entry.role}</p>
                </div>
                {entry.prestige_tier && <Badge color="violet">{entry.prestige_tier}</Badge>}
              </div>
              <div className="flex flex-wrap gap-1">
                {m.urgent && <Badge color="red">Urgent</Badge>}
                {m.new_find && <Badge color="cyan">New</Badge>}
                {m.priority_match && <Badge color="green">Priority Match</Badge>}
                {entry.type && <Badge color="gray">{entry.type}</Badge>}
              </div>
              <div className="text-xs text-gray-400 space-y-0.5">
                {entry.location && <p>{entry.location}</p>}
                {entry.salary && <p>{entry.salary}</p>}
                {entry.deadline && (
                  <p>
                    Deadline {formatDate(entry.deadline)}
                    {until !== null && until >= 0 ? ` (${until}d)` : ""}
                  </p>
                )}
              </div>
              {m.why_blurb && <p className="text-xs text-gray-300 italic">&quot;{m.why_blurb}&quot;</p>}
              <div className="flex items-center justify-between mt-auto pt-2">
                {entry.source_url && (
                  <a href={entry.source_url} target="_blank" rel="noreferrer" className="text-xs text-accent-cyan">
                    Source
                  </a>
                )}
                <Button
                  variant={tracked.has(m.id) ? "ghost" : "primary"}
                  onClick={() => track(m)}
                  disabled={tracked.has(m.id)}
                >
                  {tracked.has(m.id) ? "Tracked" : "Track"}
                </Button>
              </div>
            </Card>
          );
        })}
        {filtered.length === 0 && !syncing && (
          <p className="text-sm text-gray-500 col-span-full text-center py-12">
            No opportunities match this filter yet.
          </p>
        )}
      </div>
    </div>
  );
}
