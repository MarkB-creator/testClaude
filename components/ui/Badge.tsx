import { cn } from "@/lib/utils";

const colorMap: Record<string, string> = {
  red: "bg-red-500/15 text-red-300 border-red-500/30",
  amber: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  green: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  gray: "bg-white/5 text-gray-400 border-white/10",
  violet: "bg-accent-violet/15 text-accent-violet border-accent-violet/30",
  cyan: "bg-accent-cyan/15 text-accent-cyan border-accent-cyan/30",
};

export function Badge({
  color = "gray",
  className,
  children,
}: {
  color?: keyof typeof colorMap;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        colorMap[color],
        className
      )}
    >
      {children}
    </span>
  );
}
