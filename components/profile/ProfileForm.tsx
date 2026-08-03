"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { Profile } from "@/lib/types";

type Draft = Pick<
  Profile,
  | "name"
  | "school"
  | "degree_program"
  | "grad_year"
  | "majors"
  | "concentrations"
  | "gpa"
  | "languages"
  | "leadership"
  | "skills"
  | "awards"
  | "target_industries"
  | "target_cities"
  | "home_state"
  | "long_term_goal"
  | "personal_background"
  | "writing_voice_rules"
>;

export default function ProfileForm({ userId, profile, firstTime }: { userId: string; profile: Profile; firstTime: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>({
    name: profile.name,
    school: profile.school,
    degree_program: profile.degree_program,
    grad_year: profile.grad_year,
    majors: profile.majors,
    concentrations: profile.concentrations,
    gpa: profile.gpa,
    languages: profile.languages,
    leadership: profile.leadership,
    skills: profile.skills,
    awards: profile.awards,
    target_industries: profile.target_industries,
    target_cities: profile.target_cities,
    home_state: profile.home_state,
    long_term_goal: profile.long_term_goal,
    personal_background: profile.personal_background,
    writing_voice_rules: profile.writing_voice_rules,
  });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase.from("profiles").update(draft).eq("user_id", userId);
      router.push("/today");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardTitle>{firstTime ? "Welcome — set up your profile" : "Your Profile"}</CardTitle>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-4">
        <Field label="Name">
          <input value={draft.name ?? ""} onChange={(e) => set("name", e.target.value)} className="input" />
        </Field>
        <Field label="School">
          <input value={draft.school ?? ""} onChange={(e) => set("school", e.target.value)} className="input" />
        </Field>
        <Field label="Degree Program">
          <input
            value={draft.degree_program ?? ""}
            onChange={(e) => set("degree_program", e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Grad Year">
          <input value={draft.grad_year ?? ""} onChange={(e) => set("grad_year", e.target.value)} className="input" />
        </Field>
        <Field label="Major(s)">
          <input value={draft.majors ?? ""} onChange={(e) => set("majors", e.target.value)} className="input" />
        </Field>
        <Field label="Concentration(s)">
          <input
            value={draft.concentrations ?? ""}
            onChange={(e) => set("concentrations", e.target.value)}
            className="input"
          />
        </Field>
        <Field label="GPA (optional)">
          <input value={draft.gpa ?? ""} onChange={(e) => set("gpa", e.target.value)} className="input" />
        </Field>
        <Field label="Languages">
          <input value={draft.languages ?? ""} onChange={(e) => set("languages", e.target.value)} className="input" />
        </Field>
        <Field label="Leadership Roles">
          <input value={draft.leadership ?? ""} onChange={(e) => set("leadership", e.target.value)} className="input" />
        </Field>
        <Field label="Skills">
          <input value={draft.skills ?? ""} onChange={(e) => set("skills", e.target.value)} className="input" />
        </Field>
        <Field label="Awards / Honors / Certificates">
          <input value={draft.awards ?? ""} onChange={(e) => set("awards", e.target.value)} className="input" />
        </Field>
        <Field label="Target Industries / Functions">
          <input
            value={draft.target_industries ?? ""}
            onChange={(e) => set("target_industries", e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Target Cities">
          <input
            value={draft.target_cities ?? ""}
            onChange={(e) => set("target_cities", e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Home State / Region (optional)">
          <input value={draft.home_state ?? ""} onChange={(e) => set("home_state", e.target.value)} className="input" />
        </Field>
        <Field label="Long-Term Career Goal" full>
          <textarea
            value={draft.long_term_goal ?? ""}
            onChange={(e) => set("long_term_goal", e.target.value)}
            className="input h-16"
          />
        </Field>
        <Field label="Personal Background (optional, opt-in only)" full>
          <textarea
            value={draft.personal_background ?? ""}
            onChange={(e) => set("personal_background", e.target.value)}
            className="input h-16"
          />
        </Field>
        <Field label="Preferred Writing-Voice Rules (optional)" full>
          <textarea
            value={draft.writing_voice_rules ?? ""}
            onChange={(e) => set("writing_voice_rules", e.target.value)}
            className="input h-16"
          />
        </Field>
      </div>
      <Button onClick={save} disabled={saving || !draft.name}>
        {saving ? "Saving…" : "Save Profile"}
      </Button>
    </Card>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="text-xs text-gray-400">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
