"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function NarrativeArcBuilder({ initialArc }: { initialArc: string | null }) {
  const [arc, setArc] = useState(initialArc);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("narrative-arc", { body: {} });
      if (error) throw error;
      setArc(data.arc.content);
    } catch {
      setArc("Couldn't generate your arc right now. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!arc) return;
    await navigator.clipboard.writeText(arc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <CardTitle className="mb-0">Narrative Arc Builder</CardTitle>
        <div className="flex gap-2">
          {arc && (
            <Button variant="ghost" onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </Button>
          )}
          <Button onClick={generate} disabled={loading}>
            {loading ? "Writing…" : arc ? "Regenerate" : "Generate"}
          </Button>
        </div>
      </div>
      {arc ? (
        <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{arc}</p>
      ) : (
        <p className="text-sm text-gray-500">
          Generate a throughline connecting your immediate priority to your longer-term goal, grounded in
          your vault.
        </p>
      )}
    </Card>
  );
}
