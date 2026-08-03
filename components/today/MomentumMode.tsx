"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import type { Job } from "@/lib/types";

export default function MomentumMode({ jobs }: { jobs: Job[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<Set<string>>(new Set());

  const queue = useMemo(() => {
    const wishlist = jobs.filter((j) => j.status === "Wishlist");
    const priorityMatched = wishlist.filter((j) => j.tag);
    const rest = wishlist.filter((j) => !j.tag);
    const highFirst = (a: Job, b: Job) => {
      const order = { High: 0, Medium: 1, Low: 2 };
      return order[a.priority] - order[b.priority];
    };
    return [...priorityMatched.sort(highFirst), ...rest.sort(highFirst)].slice(0, 5);
  }, [jobs]);

  if (queue.length === 0) return null;
  const current = queue[index];

  async function markApplied() {
    const supabase = createClient();
    await supabase
      .from("jobs")
      .update({ status: "Applied", date_applied: new Date().toISOString().slice(0, 10) })
      .eq("id", current.id);
    await supabase.from("job_status_history").insert({ job_id: current.id, status: "Applied" });
    setDone((d) => new Set(d).add(current.id));
    advance();
  }

  function advance() {
    if (index < queue.length - 1) setIndex(index + 1);
    else setOpen(false);
  }

  return (
    <>
      <Button onClick={() => { setOpen(true); setIndex(0); }} className="w-full">
        Start Momentum Mode ({queue.length} queued)
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 bg-base flex flex-col items-center justify-center px-6 dot-grid">
          <button
            onClick={() => setOpen(false)}
            className="absolute top-6 right-6 text-gray-400 hover:text-white text-xl"
          >
            ×
          </button>
          <p className="text-xs uppercase tracking-widest text-gray-500 mb-2">
            {index + 1} / {queue.length}
          </p>
          <h2 className="text-3xl font-semibold text-center mb-1">{current.company}</h2>
          <p className="text-lg text-gray-400 mb-6">{current.role}</p>
          {current.location && <p className="text-sm text-gray-500 mb-8">{current.location}</p>}
          <div className="flex gap-3">
            {current.link && (
              <a href={current.link} target="_blank" rel="noreferrer">
                <Button variant="ghost">Open Listing</Button>
              </a>
            )}
            <Button onClick={markApplied}>Mark Applied</Button>
            <Button variant="ghost" onClick={advance}>
              Skip
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
