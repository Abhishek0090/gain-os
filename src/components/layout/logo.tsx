import Link from "next/link";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", tone = "light" }: { className?: string; href?: string; tone?: "light" | "dark" }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 rounded-md font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none", className)}>
      <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
        <TrendingUp className="size-5" aria-hidden />
      </span>
      <span className={cn("text-xl font-bold", tone === "dark" ? "text-sidebar-foreground" : "text-foreground")}>
        Gain<span className="text-primary">OS</span>
      </span>
    </Link>
  );
}
