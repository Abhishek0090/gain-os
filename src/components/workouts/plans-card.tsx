import Link from "next/link";
import { ClipboardList, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { deletePlanAction } from "@/actions/workouts";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDeleteButton } from "@/components/shared/confirm-delete-button";
import { formatDate } from "@/lib/format";
import type { PlanDetail } from "@/lib/services/workouts";

export function PlansCard({ plans }: { plans: PlanDetail[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Workout plans</CardTitle>
        <CardDescription>Templates you can start a session from</CardDescription>
        <CardAction>
          <Button asChild variant="outline" size="sm">
            <Link href="/workouts/plans/new"><Plus /> New plan</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {plans.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No plans yet"
            description="Create a plan such as Push, Pull and Legs to start sessions faster."
            className="py-8"
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {plans.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 rounded-2xl border bg-background/60 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{p.name}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {p.exercises.length} exercises · used {p.timesUsed} time{p.timesUsed === 1 ? "" : "s"}
                      {p.lastUsed ? `, last ${formatDate(p.lastUsed, { day: "numeric", month: "short" })}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit ${p.name}`}>
                      <Link href={`/workouts/plans/${p.id}/edit`}><Pencil /></Link>
                    </Button>
                    <ConfirmDeleteButton
                      id={p.id}
                      action={deletePlanAction}
                      title={`Delete ${p.name}?`}
                      description="The plan is removed. Workouts you already logged from it are kept."
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.name}`} className="text-muted-foreground hover:text-destructive">
                          <Trash2 />
                        </Button>
                      }
                    />
                  </div>
                </div>
                <p className="line-clamp-2 text-[13px] text-muted-foreground">
                  {p.exercises.map((e) => `${e.name} ${e.targetSets}×${e.targetReps}`).join(" · ")}
                </p>
                <Button asChild size="sm" className="mt-auto self-start">
                  <Link href={`/workouts/new?plan=${p.id}`}><Play /> Start workout</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
