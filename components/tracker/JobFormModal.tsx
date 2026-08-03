"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { Job, Tag } from "@/lib/types";

const STATUSES: Job["status"][] = [
  "Wishlist",
  "Applied",
  "Phone Screen",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

export interface JobFormValues {
  company: string;
  role: string;
  location: string;
  link: string;
  status: Job["status"];
  priority: Job["priority"];
  deadline_date: string;
  interview_date: string;
  contact_name: string;
  contact_email: string;
  notes: string;
  pdf_link: string;
  tag: Tag | "";
}

const empty: JobFormValues = {
  company: "",
  role: "",
  location: "",
  link: "",
  status: "Wishlist",
  priority: "Medium",
  deadline_date: "",
  interview_date: "",
  contact_name: "",
  contact_email: "",
  notes: "",
  pdf_link: "",
  tag: "",
};

export default function JobFormModal({
  open,
  onClose,
  onSave,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (values: JobFormValues) => Promise<void>;
  initial?: Partial<JobFormValues>;
}) {
  const [values, setValues] = useState<JobFormValues>({ ...empty, ...initial });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(values);
      setValues(empty);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit Job" : "Add Job"} wide>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <Field label="Company">
          <input required value={values.company} onChange={(e) => set("company", e.target.value)} className="input" />
        </Field>
        <Field label="Role">
          <input required value={values.role} onChange={(e) => set("role", e.target.value)} className="input" />
        </Field>
        <Field label="Location">
          <input value={values.location} onChange={(e) => set("location", e.target.value)} className="input" />
        </Field>
        <Field label="Link">
          <input value={values.link} onChange={(e) => set("link", e.target.value)} className="input" />
        </Field>
        <Field label="Status">
          <select value={values.status} onChange={(e) => set("status", e.target.value as Job["status"])} className="input">
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Priority">
          <select value={values.priority} onChange={(e) => set("priority", e.target.value as Job["priority"])} className="input">
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </Field>
        <Field label="Tag">
          <select value={values.tag} onChange={(e) => set("tag", e.target.value as Tag | "")} className="input">
            <option value="">—</option>
            <option>Reach</option>
            <option>Target</option>
            <option>Safety</option>
          </select>
        </Field>
        <Field label="Deadline">
          <input type="date" value={values.deadline_date} onChange={(e) => set("deadline_date", e.target.value)} className="input" />
        </Field>
        <Field label="Interview Date">
          <input type="date" value={values.interview_date} onChange={(e) => set("interview_date", e.target.value)} className="input" />
        </Field>
        <Field label="Contact Name">
          <input value={values.contact_name} onChange={(e) => set("contact_name", e.target.value)} className="input" />
        </Field>
        <Field label="Contact Email">
          <input value={values.contact_email} onChange={(e) => set("contact_email", e.target.value)} className="input" />
        </Field>
        <Field label="PDF Link">
          <input value={values.pdf_link} onChange={(e) => set("pdf_link", e.target.value)} className="input" />
        </Field>
        <Field label="Notes" full>
          <textarea value={values.notes} onChange={(e) => set("notes", e.target.value)} className="input h-20" />
        </Field>
        <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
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
