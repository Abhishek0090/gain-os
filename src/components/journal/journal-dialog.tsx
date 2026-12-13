"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { createJournalAction, updateJournalAction } from "@/actions/journal";
import { journalSchema, type JournalInput, type JournalValues } from "@/lib/validations/journal";
import { TOLERANCE_OPTIONS, SCALE_HINTS } from "@/lib/config/journal";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type ScaleName = "appetite" | "fullness" | "energy";

export function JournalDialog({
  trigger,
  todayKey,
  nowTime,
  entry,
}: {
  trigger: ReactNode;
  todayKey: string;
  nowTime: string;
  entry?: { id: string; values: JournalInput };
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const defaults: JournalInput = entry?.values ?? {
    date: todayKey,
    mealTime: nowTime,
    foods: "",
    appetite: 3,
    fullness: 3,
    energy: 3,
    tolerance: "GOOD",
    notes: "",
  };
  const form = useForm<JournalInput, unknown, JournalValues>({ resolver: zodResolver(journalSchema), defaultValues: defaults });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = entry ? await updateJournalAction(entry.id, values) : await createJournalAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      setOpen(false);
    });
  });

  const scale = (name: ScaleName, label: string) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel id={`j-${name}-label`}>{label}</FieldLabel>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <ToggleGroup
            type="single"
            variant="outline"
            value={String(field.value)}
            onValueChange={(v) => v && field.onChange(Number(v))}
            aria-labelledby={`j-${name}-label`}
            className="w-full"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <ToggleGroupItem key={n} value={String(n)} aria-label={`${label} ${n} of 5`} className="flex-1 data-[state=on]:border-primary/40 data-[state=on]:bg-primary/10 data-[state=on]:text-primary">
                {n}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      />
      <FieldDescription>{SCALE_HINTS[name]}</FieldDescription>
      <FieldError errors={[errors[name]]} />
    </Field>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) form.reset(defaults);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{entry ? "Edit journal entry" : "New journal entry"}</DialogTitle>
          <DialogDescription>A private note on how a meal felt. Only you can see it.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!errors.date}>
                <FieldLabel htmlFor="j-date">Date</FieldLabel>
                <Input id="j-date" type="date" max={todayKey} aria-invalid={!!errors.date} {...form.register("date")} />
                <FieldError errors={[errors.date]} />
              </Field>
              <Field data-invalid={!!errors.mealTime}>
                <FieldLabel htmlFor="j-time">Meal time</FieldLabel>
                <Input id="j-time" type="time" aria-invalid={!!errors.mealTime} {...form.register("mealTime")} />
                <FieldError errors={[errors.mealTime]} />
              </Field>
            </div>
            <Field data-invalid={!!errors.foods}>
              <FieldLabel htmlFor="j-foods">What you ate</FieldLabel>
              <Textarea id="j-foods" placeholder="e.g. rajma, rice, curd" aria-invalid={!!errors.foods} {...form.register("foods")} />
              <FieldDescription>Separate foods with commas so they can be counted.</FieldDescription>
              <FieldError errors={[errors.foods]} />
            </Field>
            {scale("appetite", "Appetite before eating")}
            {scale("fullness", "Fullness after eating")}
            {scale("energy", "Energy afterwards")}
            <Field data-invalid={!!errors.tolerance}>
              <FieldLabel id="j-tol-label">How did it sit with you?</FieldLabel>
              <Controller
                control={form.control}
                name="tolerance"
                render={({ field }) => (
                  <div role="radiogroup" aria-labelledby="j-tol-label" className="grid grid-cols-3 gap-2">
                    {TOLERANCE_OPTIONS.map((o) => (
                      <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={field.value === o.value}
                        onClick={() => field.onChange(o.value)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                          field.value === o.value ? o.activeClass : "hover:bg-muted",
                        )}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                )}
              />
              <FieldError errors={[errors.tolerance]} />
            </Field>
            <Field data-invalid={!!errors.notes}>
              <FieldLabel htmlFor="j-notes">Notes <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
              <Textarea id="j-notes" placeholder="Anything else you noticed" {...form.register("notes")} />
              <FieldError errors={[errors.notes]} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Save />} {entry ? "Save changes" : "Save entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
