"use client";

import { useState } from "react";

export interface Notification {
  id: string;
  message: string;
  severity: "red" | "amber" | "gray";
}

export default function NotificationBell({ notifications }: { notifications: Notification[] }) {
  const [open, setOpen] = useState(false);
  const hasUrgent = notifications.some((n) => n.severity === "red");

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg hover:bg-white/5 transition"
        aria-label="Notifications"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
        {notifications.length > 0 && (
          <span
            className={`absolute top-0 right-0 h-2 w-2 rounded-full ${
              hasUrgent ? "bg-red-400" : "bg-accent-cyan"
            } animate-glow`}
          />
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 glass rounded-xl p-3 space-y-2 max-h-96 overflow-y-auto z-40">
          {notifications.length === 0 ? (
            <p className="text-xs text-gray-500 p-2">You&apos;re all caught up.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`text-xs rounded-lg px-3 py-2 border ${
                  n.severity === "red"
                    ? "border-red-500/30 bg-red-500/10 text-red-200"
                    : n.severity === "amber"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                    : "border-white/10 bg-white/5 text-gray-300"
                }`}
              >
                {n.message}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
