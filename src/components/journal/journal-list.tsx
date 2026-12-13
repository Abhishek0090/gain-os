import { BookHeart, Pencil, Trash2 } from "lucide-react";
import { deleteJournalAction } from "@/actions/journal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Pager } from "@/components/shared/pager";
import { ConfirmDeleteButton } from "@/components/shared/confirm-delete-button";
import { TOLERANCE_LABELS } from "@/lib/config/journal";
import { toDateKey } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import type { JournalRow } from "@/lib/services/journal";
import { cn } from "@/lib/utils";
import { JournalDialog } from "./journal-dialog";

const TOL_CLASS = { GOOD: "bg-success-soft text-success", OKAY: "bg-warning-soft text-foreground", POOR: "bg-destructive/10 text-destructive" } as const;

function Scale({ label, value }: { label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
      {label}
      <span className="flex gap-0.5" role="img" aria-label={`${label} ${value} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={cn("size-1.5 rounded-full", n <= value ? "bg-primary" : "bg-muted")} />
        ))}
      </span>
    </span>
  );
}

export function JournalList({
  rows,
  page,
  pageCount,
  total,
  todayKey,
  nowTime,
}: {
  rows: JournalRow[];
  page: number;
  pageCount: number;
  total: number;
  todayKey: string;
  nowTime: string;
}) {
  const days = new Map<string, JournalRow[]>();
  for (const r of rows) {
    const k = toDateKey(r.date);
    days.set(k, [...(days.get(k) ?? []), r]);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Entries</CardTitle>
        <CardDescription>Your notes, newest first</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {rows.length === 0 ? (
          <EmptyState icon={BookHeart} title="No entries yet" description="After a meal, note what you ate and how you felt. Patterns appear after a few entries." />
        ) : (
          [...days.entries()].map(([key, entries]) => (
            <section key={key} aria-label={formatDate(entries[0].date, { weekday: "long", day: "numeric", month: "long" })} className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground">{formatDate(entries[0].date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3>
              <ul className="space-y-2">
                {entries.map((e) => (
                  <li key={e.id} className="flex gap-4 rounded-2xl border p-4">
                    <span className="w-12 shrink-0 pt-0.5 text-sm font-semibold tabular-nums">{e.mealTime}</span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-medium">{e.foods}</p>
                        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", TOL_CLASS[e.tolerance])}>{TOLERANCE_LABELS[e.tolerance]}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <Scale label="Appetite" value={e.appetite} />
                        <Scale label="Fullness" value={e.fullness} />
                        <Scale label="Energy" value={e.energy} />
                      </div>
                      {e.notes ? <p className="text-[13px] whitespace-pre-line text-muted-foreground">{e.notes}</p> : null}
                    </div>
                    <div className="flex shrink-0 items-start">
                      <JournalDialog
                        todayKey={todayKey}
                        nowTime={nowTime}
                        entry={{
                          id: e.id,
                          values: { date: key, mealTime: e.mealTime, foods: e.foods, appetite: e.appetite, fullness: e.fullness, energy: e.energy, tolerance: e.tolerance, notes: e.notes ?? "" },
                        }}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Edit entry at ${e.mealTime}`}>
                            <Pencil />
                          </Button>
                        }
                      />
                      <ConfirmDeleteButton
                        id={e.id}
                        action={deleteJournalAction}
                        title="Delete this entry?"
                        description={`${e.mealTime}: ${e.foods}`}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Delete entry at ${e.mealTime}`} className="text-muted-foreground hover:text-destructive">
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        <Pager page={page} pageCount={pageCount} total={total} noun="entries" hrefFor={(p) => (p > 1 ? `/journal?page=${p}` : "/journal")} />
      </CardContent>
    </Card>
  );
}
