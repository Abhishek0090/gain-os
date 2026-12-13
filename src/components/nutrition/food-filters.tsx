"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CATEGORY_LABELS } from "@/lib/config/food";

const ALL = "ALL";

type Filters = { q: string; category?: string; scope: "all" | "mine" };

function buildHref(pathname: string, f: Filters) {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.category) params.set("category", f.category);
  if (f.scope === "mine") params.set("scope", "mine");
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Search and filters live in the URL so results are shareable and the server does the querying. */
export function FoodFilters({ q, category, scope }: Filters) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(q);

  const navigate = (next: Partial<Filters>) =>
    startTransition(() => router.replace(buildHref(pathname, { q, category, scope, ...next }), { scroll: false }));

  // Debounced search-as-you-type. Changing filters resets to page 1 because the href omits it.
  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === q) return;
    const t = setTimeout(() => {
      startTransition(() => router.replace(buildHref(pathname, { q: trimmed, category, scope }), { scroll: false }));
    }, 300);
    return () => clearTimeout(t);
  }, [text, q, category, scope, pathname, router]);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search foods, e.g. paneer, dal, banana"
          aria-label="Search foods"
          className="pl-10"
        />
        {pending ? <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Loading" /> : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={category ?? ALL} onValueChange={(v) => navigate({ category: v === ALL ? undefined : v })}>
          <SelectTrigger className="w-52" aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <ToggleGroup
          type="single"
          variant="outline"
          value={scope}
          onValueChange={(v) => v && navigate({ scope: v as "all" | "mine" })}
          aria-label="Which foods"
        >
          <ToggleGroupItem value="all" className="px-4 data-[state=on]:bg-primary/10 data-[state=on]:text-primary">All foods</ToggleGroupItem>
          <ToggleGroupItem value="mine" className="px-4 data-[state=on]:bg-primary/10 data-[state=on]:text-primary">My foods</ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}
