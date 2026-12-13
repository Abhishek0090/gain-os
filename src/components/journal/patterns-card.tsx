import { Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TIME_BUCKET_LABELS, TOLERANCE_LABELS } from "@/lib/config/journal";
import { MIN_ENTRIES_FOR_PATTERNS, type journalPatterns } from "@/lib/services/journal-stats";

type Patterns = ReturnType<typeof journalPatterns>;

export function PatternsCard({ patterns, days }: { patterns: Patterns; days: number }) {
  const { tolerance } = patterns;
  const total = patterns.count;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Your patterns</CardTitle>
        <CardDescription>Counts from your own entries in the last {days} days</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="flex gap-2 rounded-2xl bg-muted/50 px-4 py-3 text-[13px] text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          These are summaries of what you wrote, not medical findings. A food appearing next to &ldquo;didn&apos;t sit well&rdquo; doesn&apos;t mean it caused it. If something keeps bothering you, talk to a doctor.
        </p>

        {!patterns.enoughData ? (
          <p className="text-sm text-muted-foreground">
            {total === 0 ? "No entries in this period yet." : `${total} entr${total === 1 ? "y" : "ies"} so far.`} Patterns show once you have {MIN_ENTRIES_FOR_PATTERNS} or more.
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-3">
              {(["appetite", "fullness", "energy"] as const).map((k) => (
                <div key={k} className="rounded-2xl bg-muted/50 px-3 py-3">
                  <dt className="text-[13px] text-muted-foreground capitalize">Avg {k}</dt>
                  <dd className="text-lg font-bold tabular-nums">{patterns.averages[k]?.toFixed(1)}<span className="text-sm font-medium text-muted-foreground"> / 5</span></dd>
                </div>
              ))}
            </dl>

            <div className="space-y-2">
              <p className="text-sm font-semibold">How meals sat with you</p>
              <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Sat well ${tolerance.GOOD}, okay ${tolerance.OKAY}, didn't sit well ${tolerance.POOR}`}>
                <span className="bg-success" style={{ width: `${(tolerance.GOOD / total) * 100}%` }} />
                <span className="bg-warning" style={{ width: `${(tolerance.OKAY / total) * 100}%` }} />
                <span className="bg-destructive" style={{ width: `${(tolerance.POOR / total) * 100}%` }} />
              </div>
              <p className="flex flex-wrap gap-x-4 text-[13px] text-muted-foreground tabular-nums">
                <span><span className="mr-1.5 inline-block size-2 rounded-full bg-success" aria-hidden />{TOLERANCE_LABELS.GOOD} {tolerance.GOOD}</span>
                <span><span className="mr-1.5 inline-block size-2 rounded-full bg-warning" aria-hidden />{TOLERANCE_LABELS.OKAY} {tolerance.OKAY}</span>
                <span><span className="mr-1.5 inline-block size-2 rounded-full bg-destructive" aria-hidden />{TOLERANCE_LABELS.POOR} {tolerance.POOR}</span>
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold">By time of day</p>
              <ul className="divide-y rounded-2xl border text-sm">
                {patterns.byTime.filter((b) => b.count > 0).map((b) => (
                  <li key={b.bucket} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span>{TIME_BUCKET_LABELS[b.bucket]}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {b.count} meal{b.count === 1 ? "" : "s"} · energy {b.energy?.toFixed(1)}
                      {b.poor ? ` · ${b.poor} didn't sit well` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold">Foods you noted alongside &ldquo;didn&apos;t sit well&rdquo;</p>
              {patterns.notedWithPoor.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">No food appears more than once next to a &ldquo;didn&apos;t sit well&rdquo; entry.</p>
              ) : (
                <ul className="divide-y rounded-2xl border text-sm">
                  {patterns.notedWithPoor.map((f) => (
                    <li key={f.food} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="font-medium capitalize">{f.food}</span>
                      <span className="text-muted-foreground tabular-nums">in {f.poor} of {f.total} entries</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
