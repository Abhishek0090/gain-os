"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Day switcher. Dates live in the URL (?date=YYYY-MM-DD); future days are not navigable. */
export function DateNav({ dateKey, prevKey, nextKey, todayKey, label }: { dateKey: string; prevKey: string; nextKey: string | null; todayKey: string; label: string }) {
  const router = useRouter();
  const href = (key: string) => (key === todayKey ? "/diary" : `/diary?date=${key}`);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="outline" size="icon" aria-label="Previous day">
        <Link href={href(prevKey)} scroll={false}><ChevronLeft /></Link>
      </Button>
      <label className="relative inline-flex h-10 items-center gap-2 rounded-xl border bg-card px-4 text-[15px] font-semibold">
        <CalendarDays className="size-4.5 text-muted-foreground" aria-hidden />
        <span>{label}</span>
        <input
          type="date"
          value={dateKey}
          max={todayKey}
          onChange={(e) => e.target.value && router.push(href(e.target.value), { scroll: false })}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label="Choose a date"
        />
      </label>
      {nextKey ? (
        <Button asChild variant="outline" size="icon" aria-label="Next day">
          <Link href={href(nextKey)} scroll={false}><ChevronRight /></Link>
        </Button>
      ) : (
        <Button variant="outline" size="icon" aria-label="Next day" disabled><ChevronRight /></Button>
      )}
      {dateKey !== todayKey ? (
        <Button asChild variant="ghost">
          <Link href="/diary" scroll={false}>Today</Link>
        </Button>
      ) : null}
    </div>
  );
}
