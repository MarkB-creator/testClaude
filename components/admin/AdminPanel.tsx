"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { OrgProfile, PinnedResource, Profile } from "@/lib/types";

export default function AdminPanel({
  userId,
  org,
  members,
  pinned,
}: {
  userId: string;
  org: OrgProfile;
  members: Profile[];
  pinned: PinnedResource[];
}) {
  return (
    <div className="space-y-6">
      <RadarRefreshCard />
      <PinResourceCard userId={userId} initialResources={pinned} />
      <MembersCard members={members} currentUserId={userId} />
      <OrgProfileCard org={org} />
    </div>
  );
}

function RadarRefreshCard() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function trigger() {
    setLoading(true);
    setResult(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("radar-refresh", { body: {} });
      if (error) throw error;
      setResult(`Sourced ${data.inserted} new opportunities into the shared Radar cache.`);
    } catch (err: any) {
      setResult(err?.message ?? "Refresh failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardTitle>Radar — Shared Sourcing Scan</CardTitle>
      <p className="text-sm text-gray-400 mb-3">
        Runs the one expensive live web-search scan for the whole org across the category framework.
        Every member's personal matches sync against this cache automatically.
      </p>
      <Button onClick={trigger} disabled={loading}>
        {loading ? "Scanning…" : "Trigger Refresh"}
      </Button>
      {result && <p className="text-xs text-gray-400 mt-2">{result}</p>}
    </Card>
  );
}

function PinResourceCard({
  userId,
  initialResources,
}: {
  userId: string;
  initialResources: PinnedResource[];
}) {
  const [resources, setResources] = useState(initialResources);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);

  async function add() {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pinned_resources")
        .insert({ posted_by_admin_id: userId, title, description, link })
        .select()
        .single();
      if (!error && data) {
        setResources((r) => [data as PinnedResource, ...r]);
        setTitle("");
        setDescription("");
        setLink("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    const supabase = createClient();
    await supabase.from("pinned_resources").delete().eq("id", id);
    setResources((r) => r.filter((x) => x.id !== id));
  }

  return (
    <Card>
      <CardTitle>Pinned Resources</CardTitle>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="input" />
        <input placeholder="Link" value={link} onChange={(e) => setLink(e.target.value)} className="input" />
        <input
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="input"
        />
      </div>
      <Button onClick={add} disabled={saving || !title.trim()}>
        Pin to everyone's feed
      </Button>
      <div className="space-y-2 mt-4">
        {resources.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
            <div>
              <p className="text-sm text-gray-100">{r.title}</p>
              {r.description && <p className="text-xs text-gray-500">{r.description}</p>}
            </div>
            <button onClick={() => remove(r.id)} className="text-xs text-red-400 hover:text-red-300">
              Remove
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}

function MembersCard({ members, currentUserId }: { members: Profile[]; currentUserId: string }) {
  const [list, setList] = useState(members);

  async function promote(userId: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .update({ is_admin: true })
      .eq("user_id", userId)
      .select()
      .single();
    if (!error && data) {
      setList((l) => l.map((m) => (m.user_id === userId ? (data as Profile) : m)));
    }
  }

  return (
    <Card>
      <CardTitle>Members</CardTitle>
      <div className="space-y-2">
        {list.map((m) => (
          <div key={m.user_id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
            <div>
              <p className="text-sm text-gray-100">{m.name || m.email}</p>
              <p className="text-xs text-gray-500">{m.email}</p>
            </div>
            <div className="flex items-center gap-2">
              {m.is_admin && <Badge color="cyan">Admin</Badge>}
              {!m.is_admin && (
                <Button variant="ghost" onClick={() => promote(m.user_id)}>
                  Promote to admin
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function OrgProfileCard({ org }: { org: OrgProfile }) {
  const [draft, setDraft] = useState(org);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from("org_profile")
        .update({
          org_name: draft.org_name,
          org_focus: draft.org_focus,
          org_partner_orgs: draft.org_partner_orgs,
          accent_violet: draft.accent_violet,
          accent_indigo: draft.accent_indigo,
          accent_cyan: draft.accent_cyan,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardTitle>Org Profile</CardTitle>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-3">
        <label className="block">
          <span className="text-xs text-gray-400">Org Name</span>
          <input
            value={draft.org_name}
            onChange={(e) => setDraft((d) => ({ ...d, org_name: e.target.value }))}
            className="input mt-1"
          />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">School Email Domain</span>
          <input value={draft.school_email_domain} disabled className="input mt-1 opacity-60" />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs text-gray-400">Org Focus / Mission</span>
          <textarea
            value={draft.org_focus}
            onChange={(e) => setDraft((d) => ({ ...d, org_focus: e.target.value }))}
            className="input mt-1 h-16"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs text-gray-400">Partner Orgs / Sponsors</span>
          <textarea
            value={draft.org_partner_orgs}
            onChange={(e) => setDraft((d) => ({ ...d, org_partner_orgs: e.target.value }))}
            className="input mt-1 h-16"
          />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">Accent — Violet</span>
          <input
            type="color"
            value={draft.accent_violet}
            onChange={(e) => setDraft((d) => ({ ...d, accent_violet: e.target.value }))}
            className="mt-1 h-9 w-full rounded-lg bg-black/30 border border-white/10"
          />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">Accent — Indigo</span>
          <input
            type="color"
            value={draft.accent_indigo}
            onChange={(e) => setDraft((d) => ({ ...d, accent_indigo: e.target.value }))}
            className="mt-1 h-9 w-full rounded-lg bg-black/30 border border-white/10"
          />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">Accent — Cyan</span>
          <input
            type="color"
            value={draft.accent_cyan}
            onChange={(e) => setDraft((d) => ({ ...d, accent_cyan: e.target.value }))}
            className="mt-1 h-9 w-full rounded-lg bg-black/30 border border-white/10"
          />
        </label>
      </div>
      <Button onClick={save} disabled={saving}>
        {saving ? "Saving…" : saved ? "Saved" : "Save Org Profile"}
      </Button>
    </Card>
  );
}
