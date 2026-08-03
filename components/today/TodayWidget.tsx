"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export default function TodayWidget({
  immediatePriority,
  prioritySetAt,
  radarMatchCount,
}: {
  immediatePriority: string | null;
  prioritySetAt: string | null;
  radarMatchCount: number;
}) {
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [windowEstimate, setWindowEstimate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load(force = false) {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("today-widget", { body: { force } });
      if (error) throw error;
      setRecommendation(data.recommendation);
      setWindowEstimate(data.priority_window_estimate ?? null);
    } catch {
      setRecommendation("Couldn't reach the AI layer right now. Try refreshing.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const daysIn = prioritySetAt
    ? Math.floor((Date.now() - new Date(prioritySetAt).getTime()) / 86400000)
    : null;

  return (
    <div className="space-y-4">
      {immediatePriority && (
        <Card className="border-accent-violet/30">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle>Immediate Priority</CardTitle>
              <p className="text-base text-gray-100 font-medium">{immediatePriority}</p>
              {windowEstimate && (
                <p className="text-xs text-gray-400 mt-2">Typical cycle: {windowEstimate}</p>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {daysIn !== null && <Badge color="violet">Day {daysIn}</Badge>}
              <Badge color="cyan">{radarMatchCount} Radar match{radarMatchCount === 1 ? "" : "es"}</Badge>
            </div>
          </div>
        </Card>
      )}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <CardTitle className="mb-0">What Should I Do Today</CardTitle>
          <Button variant="ghost" onClick={() => load(true)} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
        <p className="text-sm text-gray-200 leading-relaxed">
          {loading && !recommendation ? "Thinking…" : recommendation}
        </p>
      </Card>
    </div>
  );
}
