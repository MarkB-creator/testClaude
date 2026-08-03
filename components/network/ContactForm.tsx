"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import type { Contact } from "@/lib/types";

export default function ContactForm({
  userId,
  jobId,
  onSaved,
}: {
  userId: string;
  jobId?: string | null;
  onSaved: (contact: Contact) => void;
}) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [org, setOrg] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [relationshipType, setRelationshipType] = useState("");
  const [priority, setPriority] = useState<Contact["priority"]>("Medium");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("contacts")
        .insert({
          user_id: userId,
          job_id: jobId ?? null,
          name,
          title,
          org,
          linkedin,
          relationship_type: relationshipType,
          priority,
          last_touchpoint: new Date().toISOString().slice(0, 10),
        })
        .select()
        .single();
      if (!error && data) {
        onSaved(data as Contact);
        setName("");
        setTitle("");
        setOrg("");
        setLinkedin("");
        setRelationshipType("");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2 items-end text-xs">
      <input
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="input !w-32"
      />
      <input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="input !w-28"
      />
      <input
        placeholder="Org"
        value={org}
        onChange={(e) => setOrg(e.target.value)}
        className="input !w-28"
      />
      <input
        placeholder="LinkedIn"
        value={linkedin}
        onChange={(e) => setLinkedin(e.target.value)}
        className="input !w-32"
      />
      <input
        placeholder="Relationship"
        value={relationshipType}
        onChange={(e) => setRelationshipType(e.target.value)}
        className="input !w-28"
      />
      <select value={priority} onChange={(e) => setPriority(e.target.value as Contact["priority"])} className="input !w-24">
        <option>High</option>
        <option>Medium</option>
        <option>Low</option>
      </select>
      <Button type="submit" disabled={saving}>
        Add
      </Button>
    </form>
  );
}
