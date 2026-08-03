"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import ContactForm from "./ContactForm";
import { daysSince, formatDate } from "@/lib/utils";
import type { Contact, Job } from "@/lib/types";

export default function NetworkBoard({
  userId,
  initialContacts,
  jobs,
}: {
  userId: string;
  initialContacts: Contact[];
  jobs: Job[];
}) {
  const [contacts, setContacts] = useState(initialContacts);

  const references = contacts.filter((c) => c.is_reference);
  const others = contacts.filter((c) => !c.is_reference);

  function jobLabel(jobId: string | null) {
    if (!jobId) return null;
    const j = jobs.find((j) => j.id === jobId);
    return j ? `${j.company} — ${j.role}` : null;
  }

  async function toggleReference(contact: Contact) {
    const supabase = createClient();
    const { data } = await supabase
      .from("contacts")
      .update({ is_reference: !contact.is_reference })
      .eq("id", contact.id)
      .select()
      .single();
    if (data) setContacts((cs) => cs.map((c) => (c.id === contact.id ? (data as Contact) : c)));
  }

  async function updateTouchpoint(contact: Contact) {
    const supabase = createClient();
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await supabase
      .from("contacts")
      .update({ last_touchpoint: today })
      .eq("id", contact.id)
      .select()
      .single();
    if (data) setContacts((cs) => cs.map((c) => (c.id === contact.id ? (data as Contact) : c)));
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle>Add Contact</CardTitle>
        <ContactForm userId={userId} onSaved={(c) => setContacts((cs) => [c, ...cs])} />
      </Card>

      <Card>
        <CardTitle>All Contacts</CardTitle>
        <div className="space-y-2">
          {others.map((c) => {
            const since = daysSince(c.last_touchpoint);
            const overdue = since !== null && since >= 14;
            return (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-2"
              >
                <div>
                  <p className="text-sm text-gray-100">
                    {c.name}{" "}
                    <span className="text-gray-500 text-xs">
                      {c.title ? `— ${c.title}` : ""} {c.org ? `@ ${c.org}` : ""}
                    </span>
                  </p>
                  <div className="flex gap-2 mt-1 text-xs text-gray-500 flex-wrap">
                    {jobLabel(c.job_id) && <span>{jobLabel(c.job_id)}</span>}
                    {c.linkedin && (
                      <a href={c.linkedin} target="_blank" rel="noreferrer" className="text-accent-cyan">
                        LinkedIn
                      </a>
                    )}
                    {c.relationship_type && <span>{c.relationship_type}</span>}
                    {c.referral_status && <span>Referral: {c.referral_status}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge color={c.priority === "High" ? "red" : c.priority === "Medium" ? "amber" : "gray"}>
                    {c.priority}
                  </Badge>
                  {overdue && <Badge color="amber">Follow up — {since}d</Badge>}
                  <Button variant="ghost" onClick={() => updateTouchpoint(c)}>
                    Log touch
                  </Button>
                  <button
                    onClick={() => toggleReference(c)}
                    className="text-xs text-gray-400 hover:text-white"
                  >
                    {c.is_reference ? "Unmark reference" : "Mark reference"}
                  </button>
                </div>
              </div>
            );
          })}
          {others.length === 0 && <p className="text-sm text-gray-500">No contacts yet.</p>}
        </div>
      </Card>

      <Card>
        <CardTitle>Reference Tracker</CardTitle>
        <div className="space-y-2">
          {references.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
              <span>
                {c.name} {c.title ? `— ${c.title}` : ""} {c.org ? `@ ${c.org}` : ""}
              </span>
              <span className="text-xs text-gray-500">
                Last touch {c.last_touchpoint ? formatDate(c.last_touchpoint) : "—"}
              </span>
            </div>
          ))}
          {references.length === 0 && <p className="text-sm text-gray-500">No references marked yet.</p>}
        </div>
      </Card>
    </div>
  );
}
