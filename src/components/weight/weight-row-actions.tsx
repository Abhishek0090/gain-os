"use client";

import { useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteWeightAction } from "@/actions/weight";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { WeightEntryDialog } from "@/components/dashboard/log-weight-dialog";

export function WeightRowActions({
  entry,
  todayKey,
  label,
}: {
  entry: { id: string; date: string; weightKg: number; note: string | null };
  todayKey: string;
  label: string;
}) {
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const res = await deleteWeightAction(entry.id);
      if (res.ok) toast.success(res.message ?? "Deleted");
      else toast.error(res.error);
    });

  return (
    <div className="flex justify-end gap-0.5">
      <WeightEntryDialog
        todayKey={todayKey}
        entry={entry}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Edit weigh-in on ${label}`}>
            <Pencil />
          </Button>
        }
      />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Delete weigh-in on ${label}`} disabled={pending} className="text-muted-foreground hover:text-destructive">
            <Trash2 />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the weigh-in on {label}?</AlertDialogTitle>
            <AlertDialogDescription>
              {entry.weightKg.toFixed(1)} kg will be removed from your history, chart and trend.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
