"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import NotificationBell, { Notification } from "./NotificationBell";

const TABS = [
  { href: "/today", label: "Today" },
  { href: "/tracker", label: "Tracker" },
  { href: "/radar", label: "Radar" },
  { href: "/documents", label: "Documents" },
  { href: "/analytics", label: "Analytics" },
  { href: "/network", label: "Network" },
  { href: "/long-game", label: "Long Game" },
];

export default function SideNav({
  name,
  isAdmin,
  orgName,
  notifications,
}: {
  name: string | null;
  isAdmin: boolean;
  orgName: string;
  notifications: Notification[];
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <nav className="glass sticky top-0 z-30 flex flex-col md:flex-row md:items-center gap-2 md:gap-1 px-3 py-2 md:px-5 border-b border-white/5 rounded-none">
      <div className="flex items-center justify-between md:mr-6">
        <span className="text-sm font-semibold tracking-tight text-gray-100">{orgName}</span>
      </div>
      <div className="flex flex-wrap gap-1 flex-1">
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm transition",
              pathname?.startsWith(tab.href)
                ? "bg-accent-violet/20 text-white"
                : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
            )}
          >
            {tab.label}
          </Link>
        ))}
        {isAdmin && (
          <Link
            href="/admin"
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm transition",
              pathname?.startsWith("/admin")
                ? "bg-accent-cyan/20 text-white"
                : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
            )}
          >
            Admin
          </Link>
        )}
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-400">
        <NotificationBell notifications={notifications} />
        <Link href="/profile" className="hidden md:inline hover:text-white">
          {name}
        </Link>
        <button onClick={signOut} className="hover:text-white">
          Sign out
        </button>
      </div>
    </nav>
  );
}
