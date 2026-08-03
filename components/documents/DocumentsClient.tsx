"use client";

import { useState } from "react";
import VaultIntakeWizard from "./VaultIntakeWizard";
import VaultEditor from "./VaultEditor";
import Generator from "./Generator";
import type { Job, Profile, Vault } from "@/lib/types";

export default function DocumentsClient({
  userId,
  vault,
  profile,
  jobs,
}: {
  userId: string;
  vault: Vault | null;
  profile: Profile | null;
  jobs: Job[];
}) {
  const [localVault, setLocalVault] = useState(vault);
  const [refreshKey, setRefreshKey] = useState(0);

  if (!localVault || localVault.is_empty) {
    return (
      <VaultIntakeWizard
        userId={userId}
        prefill={{ education: buildEducationString(profile), leadership: profile?.leadership ?? "" }}
        onSaved={() => {
          setRefreshKey((k) => k + 1);
          setLocalVault((v) => (v ? { ...v, is_empty: false } : v));
          window.location.reload();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <VaultEditor key={refreshKey} userId={userId} vault={localVault} />
      <Generator jobs={jobs} />
    </div>
  );
}

function buildEducationString(profile: Profile | null): string {
  if (!profile) return "";
  const parts = [
    profile.school,
    profile.degree_program && `${profile.degree_program}${profile.grad_year ? ` | Expected ${profile.grad_year}` : ""}`,
    profile.majors && `Major(s): ${profile.majors}`,
    profile.concentrations && `Concentration(s): ${profile.concentrations}`,
    profile.gpa && `GPA: ${profile.gpa}`,
    profile.awards && `Awards: ${profile.awards}`,
  ].filter(Boolean);
  return parts.join("\n");
}
