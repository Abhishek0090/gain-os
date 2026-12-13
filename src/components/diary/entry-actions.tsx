"use client";

import { useState, useTransition } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteFoodEntryAction, updateFoodEntryAction } from "@/actions/diary";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
import type { MealType } from "@/lib/generated/prisma/enums";
import type { DayEntry } from "@/lib/services/nutrition";
import { parseQuantity, PortionFields, type PortionState } from "./portion-fields";

export function EntryActions({ entry, mealType }: { entry: DayEntry; mealType: MealType }) {
  const [open, setOpen] = useState(false);
  const [portion, setPortion] = useState<PortionState>({ quantity: String(entry.quantity), unit: entry.unit, mealType });
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const save = () => {
    const quantity = parseQuantity(portion.quantity);
    if (!quantity) {
      setError("Enter a quantity between 0 and 5000");
      return;
    }
    startTransition(async () => {
      const res = await updateFoodEntryAction({ entryId: entry.id, mealType: portion.mealType, quantity, unit: portion.unit });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "Updated");
      setOpen(false);
    });
  };

  const remove = () =>
    startTransition(async () => {
      const res = await deleteFoodEntryAction(entry.id);
      if (res.ok) toast.success(res.message ?? "Removed");
      else toast.error(res.error);
    });

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) {
            setPortion({ quantity: String(entry.quantity), unit: entry.unit, mealType });
            setError(undefined);
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${entry.name}`}>
            <Pencil />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {entry.name}</DialogTitle>
            <DialogDescription>
              {entry.food.archived
                ? "This food was removed from your list, but you can still change this entry."
                : "Nutrition is recalculated from the food's current values."}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            noValidate
            className="space-y-6"
          >
            <PortionFields food={entry.food} value={portion} onChange={setPortion} errors={{ quantity: error }} />
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : null} Save changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${entry.name}`} disabled={pending} className="text-muted-foreground hover:text-destructive">
            <Trash2 />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {entry.name}?</AlertDialogTitle>
            <AlertDialogDescription>This removes the entry from your diary and updates the day&apos;s totals.</AlertDialogDescription>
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
