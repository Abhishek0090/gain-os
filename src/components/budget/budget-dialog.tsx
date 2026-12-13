"use client";

import { useState, useTransition } from "react";
import { Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { setMonthBudgetAction } from "@/actions/budget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

export function BudgetDialog({ month, monthLabel, amount, currency }: { month: string; monthLabel: string; amount: number; currency: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(amount));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const res = await setMonthBudgetAction({ month, amount: value });
      if (!res.ok) {
        setError(res.fieldErrors?.amount?.[0] ?? res.error);
        return;
      }
      toast.success(res.message ?? "Saved");
      setOpen(false);
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setValue(String(amount));
          setError(undefined);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline"><Pencil /> Set budget</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Budget for {monthLabel}</DialogTitle>
          <DialogDescription>Applies to this month only. Your default for new months is in Settings.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          noValidate
          className="space-y-6"
        >
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="mb-amount">Amount ({currency})</FieldLabel>
            <Input id="mb-amount" type="number" inputMode="decimal" min={0} step="100" autoFocus value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!!error} />
            <FieldDescription>Food only: groceries, milk, eggs, supplements, eating out.</FieldDescription>
            <FieldError>{error}</FieldError>
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null} Save budget
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
