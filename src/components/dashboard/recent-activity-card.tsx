import { BookHeart, Dumbbell, History, Salad, Scale, Wallet, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import type { ActivityItem } from "@/lib/services/dashboard";
import { cn } from "@/lib/utils";

const KIND: Record<ActivityItem["kind"], { icon: LucideIcon; tone: string }> = {
  food: { icon: Salad, tone: "bg-calories/12 text-calories" },
  weight: { icon: Scale, tone: "bg-success-soft text-success" },
  workout: { icon: Dumbbell, tone: "bg-carbs/12 text-carbs" },
  purchase: { icon: Wallet, tone: "bg-warning-soft text-warning" },
  journal: { icon: BookHeart, tone: "bg-secondary text-secondary-foreground" },
};

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function relative(at: Date, now: Date) {
  const minutes = Math.round((at.getTime() - now.getTime()) / 60_000);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  return rtf.format(Math.round(hours / 24), "day");
}

export function RecentActivityCard({ items, now }: { items: ActivityItem[]; now: Date }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>Your latest records</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {items.length === 0 ? (
          <EmptyState icon={History} title="Nothing yet" description="Meals, weigh-ins, workouts and purchases appear here." className="py-8" />
        ) : (
          <ol className="relative space-y-4 before:absolute before:inset-y-2 before:left-5 before:w-px before:bg-border">
            {items.map((item) => {
              const { icon: Icon, tone } = KIND[item.kind];
              return (
                <li key={item.id} className="relative flex items-start gap-3">
                  <span className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full ring-4 ring-card", tone)}>
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="truncate text-[15px] font-medium">{item.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                  <time dateTime={item.at.toISOString()} className="shrink-0 pt-0.5 text-xs text-muted-foreground">
                    {relative(item.at, now)}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
