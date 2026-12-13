"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createPlanAction, updatePlanAction } from "@/actions/workouts";
import { planSchema, type PlanInput, type PlanValues } from "@/lib/validations/workout";
import { MUSCLE_GROUP_LABELS } from "@/lib/config/workouts";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { ExerciseOption } from "@/lib/services/workouts";
import { ExercisePicker } from "./exercise-picker";

export function PlanForm({ planId, defaults, exercises: initial }: { planId?: string; defaults: PlanInput; exercises: ExerciseOption[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [exercises, setExercises] = useState(initial);
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const form = useForm<PlanInput, unknown, PlanValues>({ resolver: zodResolver(planSchema), defaultValues: defaults });
  const { errors } = form.formState;
  const list = useFieldArray({ control: form.control, name: "exercises" });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = planId ? await updatePlanAction(planId, values) : await createPlanAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      router.push("/workouts");
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Plan details</CardTitle>
          <CardDescription>A plan is a template. Start a workout from it and adjust the sets on the day.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="p-name">Name</FieldLabel>
              <Input id="p-name" placeholder="e.g. Upper body A" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="p-desc">Description <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
              <Textarea id="p-desc" placeholder="e.g. Monday and Thursday" {...form.register("description")} />
              <FieldError errors={[errors.description]} />
            </Field>
            <Button type="submit" size="lg" disabled={pending} className="w-full">
              {pending ? <Loader2 className="animate-spin" /> : <Save />} {planId ? "Save plan" : "Create plan"}
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="min-w-0 space-y-3">
        {list.fields.map((field, i) => {
          const ex = byId.get(form.getValues(`exercises.${i}.exerciseId`));
          const err = errors.exercises?.[i];
          const name = ex?.name ?? "Exercise";
          return (
            <div key={field.id} role="group" aria-label={name} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
              <div className="min-w-40 flex-1">
                <p className="truncate text-[15px] font-semibold">{name}</p>
                <p className="text-[13px] text-muted-foreground">{ex ? MUSCLE_GROUP_LABELS[ex.muscleGroup] : ""}</p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Input type="number" min={1} max={20} className="w-20" aria-label={`${name} target sets`} aria-invalid={!!err?.targetSets} {...form.register(`exercises.${i}.targetSets`, { valueAsNumber: true })} />
                sets
              </label>
              <span className="text-muted-foreground">×</span>
              <label className="flex items-center gap-2 text-sm">
                <Input type="number" min={1} max={100} className="w-20" aria-label={`${name} target reps`} aria-invalid={!!err?.targetReps} {...form.register(`exercises.${i}.targetReps`, { valueAsNumber: true })} />
                reps
              </label>
              <div className="flex gap-0.5">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => list.move(i, i - 1)}><ArrowUp /></Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${name} down`} disabled={i === list.fields.length - 1} onClick={() => list.move(i, i + 1)}><ArrowDown /></Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${name}`} className="text-muted-foreground hover:text-destructive" onClick={() => list.remove(i)}><Trash2 /></Button>
              </div>
              {err?.targetSets?.message || err?.targetReps?.message ? (
                <p className="w-full text-[13px] text-destructive">{err?.targetSets?.message ?? err?.targetReps?.message}</p>
              ) : null}
            </div>
          );
        })}
        {typeof errors.exercises?.message === "string" ? <p className="text-sm text-destructive" role="alert">{errors.exercises.message}</p> : null}
        <ExercisePicker
          exercises={exercises}
          onPick={(e) => list.append({ exerciseId: e.id, targetSets: 3, targetReps: 10 })}
          onCreated={(e) => setExercises((xs) => [...xs, e])}
        />
      </div>
    </form>
  );
}
