"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { logWeightAction, updateWeightAction } from "@/actions/weight";
import { weightEntrySchema, type WeightEntryInput, type WeightEntryValues } from "@/lib/validations/weight";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";

type Props = {
  todayKey: string;
  trigger: ReactNode;
  /** Present when editing an existing entry. */
  entry?: { id: string; date: string; weightKg: number; note: string | null };
  lastWeightKg?: number;
};

export function WeightEntryDialog({ todayKey, trigger, entry, lastWeightKg }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const defaults: WeightEntryInput = entry
    ? { date: entry.date, weightKg: entry.weightKg, note: entry.note ?? "" }
    : { date: todayKey, weightKg: lastWeightKg as number, note: "" };
  const form = useForm<WeightEntryInput, unknown, WeightEntryValues>({
    resolver: zodResolver(weightEntrySchema),
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = entry ? await updateWeightAction({ ...values, entryId: entry.id }) : await logWeightAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      setOpen(false);
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) form.reset(defaults);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{entry ? "Edit weigh-in" : "Log your weight"}</DialogTitle>
          <DialogDescription>
            {entry ? "Change the weight, date or note for this entry." : "One entry per day. Logging the same date again replaces it."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <FieldGroup>
            <Field data-invalid={!!errors.weightKg}>
              <FieldLabel htmlFor="w-weight">Weight (kg)</FieldLabel>
              <Input
                id="w-weight"
                type="number"
                inputMode="decimal"
                step="0.1"
                autoFocus
                aria-invalid={!!errors.weightKg}
                {...form.register("weightKg", { valueAsNumber: true })}
              />
              <FieldDescription>Weigh at the same time each day, ideally in the morning.</FieldDescription>
              <FieldError errors={[errors.weightKg]} />
            </Field>
            <Field data-invalid={!!errors.date}>
              <FieldLabel htmlFor="w-date">Date</FieldLabel>
              <Input id="w-date" type="date" max={todayKey} aria-invalid={!!errors.date} {...form.register("date")} />
              <FieldError errors={[errors.date]} />
            </Field>
            <Field data-invalid={!!errors.note}>
              <FieldLabel htmlFor="w-note">
                Note <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Input id="w-note" maxLength={200} placeholder="e.g. after a heavy dinner" {...form.register("note")} />
              <FieldError errors={[errors.note]} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              {entry ? "Save changes" : "Save weight"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LogWeightDialog({ todayKey, lastWeightKg, size = "sm" }: { todayKey: string; lastWeightKg?: number; size?: "sm" | "default" }) {
  return (
    <WeightEntryDialog
      todayKey={todayKey}
      lastWeightKg={lastWeightKg}
      trigger={
        <Button size={size}>
          <Plus /> Log weight
        </Button>
      }
    />
  );
}
