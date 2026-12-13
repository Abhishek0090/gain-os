import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Previous/next pagination with client-side navigation. Server Component. */
export function Pager({
  page,
  pageCount,
  total,
  noun,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  total: number;
  noun: string;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {pageCount} · {total} {noun}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button asChild variant="outline">
            <Link href={hrefFor(page - 1)} scroll={false}><ChevronLeft /> Previous</Link>
          </Button>
        ) : (
          <Button variant="outline" disabled><ChevronLeft /> Previous</Button>
        )}
        {page < pageCount ? (
          <Button asChild variant="outline">
            <Link href={hrefFor(page + 1)} scroll={false}>Next <ChevronRight /></Link>
          </Button>
        ) : (
          <Button variant="outline" disabled>Next <ChevronRight /></Button>
        )}
      </div>
    </nav>
  );
}
