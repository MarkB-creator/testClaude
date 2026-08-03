"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";
import type { Signal } from "@/lib/types";

const categoryColor: Record<Signal["category"], "violet" | "cyan" | "green" | "amber"> = {
  "Talking Point": "violet",
  "Timing Signal": "amber",
  "Network Signal": "cyan",
  "Opportunity Alert": "green",
};

export default function SignalFeedPanel({ initialSignals }: { initialSignals: Signal[] }) {
  const [signals, setSignals] = useState(initialSignals);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("signal-feed", { body: {} });
      if (error) throw error;
      const { data: fresh } = await supabase
        .from("signals")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      setSignals((fresh as Signal[]) ?? []);
    } finally {
      setLoading(false);
    }
  }

  async function copy(signal: Signal) {
    await navigator.clipboard.writeText(signal.content);
    setCopiedId(signal.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <CardTitle className="mb-0">Real-Time Industry Signal Feed</CardTitle>
        <Button variant="ghost" onClick={refresh} disabled={loading}>
          {loading ? "Scanning…" : "Refresh"}
        </Button>
      </div>
      <div className="space-y-2">
        {signals.map((s) => (
          <div key={s.id} className="rounded-lg bg-white/5 px-3 py-2">
            <div className="flex items-center justify-between mb-1">
              <Badge color={categoryColor[s.category]}>{s.category}</Badge>
              <span className="text-xs text-gray-500">{formatDate(s.created_at)}</span>
            </div>
            <p className="text-sm text-gray-200">{s.content}</p>
            <div className="flex items-center justify-between mt-1">
              {s.source_url && (
                <a href={s.source_url} target="_blank" rel="noreferrer" className="text-xs text-accent-cyan">
                  Source
                </a>
              )}
              <button onClick={() => copy(s)} className="text-xs text-gray-400 hover:text-white ml-auto">
                {copiedId === s.id ? "Copied" : "Use in Cover Letter"}
              </button>
            </div>
          </div>
        ))}
        {signals.length === 0 && (
          <p className="text-sm text-gray-500">No signals yet — hit refresh to scan.</p>
        )}
      </div>
    </Card>
  );
}
