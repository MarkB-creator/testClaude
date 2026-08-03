"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

const ITEMS = [
  "Resume generated",
  "Cover letter done",
  "ATS reviewed",
  "PDF attached",
  "Contact noted",
  "Link confirmed",
];

export default function FinalizeChecklistModal({
  open,
  onClose,
  onConfirm,
  companyRole,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  companyRole: string;
}) {
  const [checked, setChecked] = useState<boolean[]>(ITEMS.map(() => false));
  const allChecked = checked.every(Boolean);

  return (
    <Modal open={open} onClose={onClose} title={`Finalize: ${companyRole}`}>
      <div className="space-y-2 mb-4">
        {ITEMS.map((item, i) => (
          <label key={item} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={checked[i]}
              onChange={(e) =>
                setChecked((c) => c.map((v, idx) => (idx === i ? e.target.checked : v)))
              }
              className="accent-violet-600"
            />
            {item}
          </label>
        ))}
      </div>
      <div className="flex justify-between items-center">
        <p className="text-xs text-gray-500">All boxes optional to override.</p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            variant={allChecked ? "primary" : "danger"}
          >
            {allChecked ? "Mark Applied" : "Override & Mark Applied"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
