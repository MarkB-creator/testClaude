import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger";
}

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "primary" && "bg-accent-violet/80 hover:bg-accent-violet text-white",
        variant === "ghost" && "bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10",
        variant === "danger" && "bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30",
        className
      )}
      {...props}
    />
  );
}
