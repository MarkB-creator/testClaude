"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({
  schoolDomain,
  isConfigured,
}: {
  schoolDomain: string;
  isConfigured: boolean;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (!isConfigured) {
    return (
      <div className="glass rounded-2xl p-6 text-sm text-gray-300">
        This club instance hasn&apos;t finished setup yet. Ask your admin to run{" "}
        <code className="text-accent-cyan">npm run seed:org</code> with the ORG PROFILE filled in.
      </div>
    );
  }

  if (status === "sent") {
    return (
      <div className="glass rounded-2xl p-6 text-center">
        <p className="text-sm text-gray-200">
          Check <span className="text-accent-cyan">{email}</span> for your magic link.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 space-y-4">
      <div>
        <label className="text-xs uppercase tracking-wide text-gray-400">
          {schoolDomain ? `Your @${schoolDomain} email` : "Your school email"}
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={schoolDomain ? `you@${schoolDomain}` : "you@school.edu"}
          className="mt-1 w-full rounded-lg bg-black/30 border border-white/10 px-3 py-2 text-sm outline-none focus:border-accent-violet"
        />
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-lg bg-accent-violet/80 hover:bg-accent-violet neon-glow py-2 text-sm font-medium transition disabled:opacity-50"
      >
        {status === "sending" ? "Sending link…" : "Send magic link"}
      </button>
    </form>
  );
}
