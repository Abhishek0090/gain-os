import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { isValidTimezone, toDateKey, today } from "@/lib/dates";
import { getJournalPatterns, listJournalEntries } from "@/lib/services/journal";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { JournalDialog } from "@/components/journal/journal-dialog";
import { JournalList } from "@/components/journal/journal-list";
import { PatternsCard } from "@/components/journal/patterns-card";

export const metadata: Metadata = { title: "Food Journal" };

const pageSchema = z.coerce.number<number>().int().min(1).max(10_000).catch(1);
const PATTERN_DAYS = 30;

function nowTime(timezone: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: isValidTimezone(timezone) ? timezone : "Asia/Kolkata" }).format(new Date());
}

export default function JournalPage({ searchParams }: PageProps<"/journal">) {
  return (
    <Suspense fallback={<JournalSkeleton />}>
      <Journal searchParams={searchParams} />
    </Suspense>
  );
}

async function Journal({ searchParams }: { searchParams: PageProps<"/journal">["searchParams"] }) {
  const { user, profile } = await requireOnboardedUser();
  const day = today(profile.timezone);
  const todayKey = toDateKey(day);
  const time = nowTime(profile.timezone);
  const page = pageSchema.parse((await searchParams).page);
  const [list, patterns] = await Promise.all([listJournalEntries(user.id, page), getJournalPatterns(user.id, day, PATTERN_DAYS)]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food Journal"
        description="A private record of what you ate and how it felt, so you can spot your own patterns."
        actions={<JournalDialog todayKey={todayKey} nowTime={time} trigger={<Button><Plus /> New entry</Button>} />}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="min-w-0">
          <JournalList rows={list.items} page={list.page} pageCount={list.pageCount} total={list.total} todayKey={todayKey} nowTime={time} />
        </div>
        <div className="min-w-0 xl:sticky xl:top-26">
          <PatternsCard patterns={patterns} days={PATTERN_DAYS} />
        </div>
      </div>
    </div>
  );
}

function JournalSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading journal">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    </div>
  );
}
