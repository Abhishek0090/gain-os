import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CircleDot, Info, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { NextStep } from "@/lib/services/next-steps";
import { cn } from "@/lib/utils";

const TONE = {
  action: { icon: CircleDot, className: "text-primary" },
  info: { icon: Info, className: "text-warning" },
  good: { icon: CheckCircle2, className: "text-success" },
} as const;

export function CoachCard({ steps }: { steps: NextStep[] }) {
  return (
    <Card className="relative h-full">
      <div aria-hidden className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-primary/10 blur-3xl" />
      <CardHeader className="relative">
        <CardTitle className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="size-4.5" aria-hidden />
          </span>
          Coach recommendations
        </CardTitle>
        <CardDescription>Based only on what you have logged</CardDescription>
      </CardHeader>
      <CardContent className="relative flex-1">
        <ul className="space-y-2">
          {steps.map((s) => {
            const { icon: Icon, className } = TONE[s.tone];
            return (
              <li key={s.id}>
                <Link
                  href={s.href}
                  className="group flex items-start gap-3 rounded-2xl p-3 text-[15px] transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <Icon className={cn("mt-0.5 size-4 shrink-0", className)} aria-hidden />
                  <span className="flex-1">{s.text}</span>
                  <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
      <CardFooter className="relative justify-between gap-3">
        <p className="text-xs text-muted-foreground">General guidance, not medical advice.</p>
        <Button asChild size="sm" variant="outline">
          <Link href="/coach">Ask the coach</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
