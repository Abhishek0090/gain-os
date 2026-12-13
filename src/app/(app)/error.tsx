"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border bg-card p-10 text-center shadow-sm">
      <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">This page couldn&apos;t load</h2>
        <p className="text-sm text-muted-foreground">
          Your data is safe. Try again, and if it keeps happening, reload the page.
          {error.digest ? <span className="mt-2 block font-mono text-xs">Ref: {error.digest}</span> : null}
        </p>
      </div>
      <Button onClick={reset}><RotateCcw /> Try again</Button>
    </div>
  );
}
