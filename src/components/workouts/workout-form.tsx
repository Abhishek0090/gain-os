"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Copy, Loader2, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { createWorkoutAction, updateWorkoutAction } from "@/actions/workouts";
import { workoutSchema, type WorkoutInput, type WorkoutValues } from "@/lib/validations/workout";
import { MUSCLE_GROUP_LABELS } from "@/lib/config/workouts";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { ExerciseOption } from "@/lib/services/workouts";
import { ExercisePicker } from "./exercise-picker";

type LastSets = Record<string, { reps: number; weightKg: number }[]>;

export function WorkoutForm({
  workoutId,
  defaults,
  exercises: initialExercises,
  lastSets,
  todayKey,
}: {
  workoutId?: string;
  defaults: WorkoutInput;
  exercises: ExerciseOption[];
  lastSets: LastSets;
  todayKey: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [exercises, setExercises] = useState(initialExercises);
  const byId = new Map(exercises.map((e) => [e.id, e]));

  const form = useForm<WorkoutInput, unknown, WorkoutValues>({ resolver: zodResolver(workoutSchema), defaultValues: defaults });
  const { errors } = form.formState;
  const list = useFieldArray({ control: form.control, name: "exercises" });

  const addExercise = (e: ExerciseOption) => {
    const previous = lastSets[e.id];
    list.append({ exerciseId: e.id, sets: previous?.length ? previous.map((s) => ({ ...s })) : [{ reps: 8, weightKg: 0 }] });
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = workoutId ? await updateWorkoutAction(workoutId, values) : await createWorkoutAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      router.push(`/workouts/${res.data.id}`);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-4">
        {list.fields.length === 0 ? (
          <p className="rounded-3xl border border-dashed bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
            Add the exercises you did. Sets start from what you logged last time for that exercise.
          </p>
        ) : null}
        {list.fields.map((field, index) => {
          const ex = byId.get(form.getValues(`exercises.${index}.exerciseId`));
          return (
            <ExerciseBlock
              key={field.id}
              index={index}
              count={list.fields.length}
              name={ex?.name ?? "Exercise"}
              group={ex ? MUSCLE_GROUP_LABELS[ex.muscleGroup] : ""}
              control={form.control}
              register={form.register}
              errors={errors}
              lastSetOf={(j) => form.getValues(`exercises.${index}.sets.${j}`)}
              onRemove={() => list.remove(index)}
              onMove={(to) => list.move(index, to)}
            />
          );
        })}
        {typeof errors.exercises?.message === "string" ? <p className="text-sm text-destructive" role="alert">{errors.exercises.message}</p> : null}
        <ExercisePicker exercises={exercises} onPick={addExercise} onCreated={(e) => setExercises((xs) => [...xs, e])} />
      </div>

      <Card className="xl:sticky xl:top-26">
        <CardHeader>
          <CardTitle>Session details</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="w-name">Name</FieldLabel>
              <Input id="w-name" placeholder="e.g. Push day" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!errors.date}>
                <FieldLabel htmlFor="w-date">Date</FieldLabel>
                <Input id="w-date" type="date" max={todayKey} aria-invalid={!!errors.date} {...form.register("date")} />
                <FieldError errors={[errors.date]} />
              </Field>
              <Field data-invalid={!!errors.durationMin}>
                <FieldLabel htmlFor="w-duration">Minutes</FieldLabel>
                <Input
                  id="w-duration"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="Optional"
                  aria-invalid={!!errors.durationMin}
                  {...form.register("durationMin", { setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)) })}
                />
                <FieldError errors={[errors.durationMin]} />
              </Field>
            </div>
            <Field data-invalid={!!errors.notes}>
              <FieldLabel htmlFor="w-notes">Notes <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
              <Textarea id="w-notes" placeholder="How did it feel?" {...form.register("notes")} />
              <FieldError errors={[errors.notes]} />
            </Field>
            <Button type="submit" disabled={pending} size="lg" className="w-full">
              {pending ? <Loader2 className="animate-spin" /> : <Save />} {workoutId ? "Save changes" : "Save workout"}
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>
    </form>
  );
}

function ExerciseBlock({
  index,
  count,
  name,
  group,
  control,
  register,
  errors,
  lastSetOf,
  onRemove,
  onMove,
}: {
  index: number;
  count: number;
  name: string;
  group: string;
  control: Control<WorkoutInput, unknown, WorkoutValues>;
  register: UseFormRegister<WorkoutInput>;
  errors: FieldErrors<WorkoutInput>;
  lastSetOf: (setIndex: number) => { reps: number; weightKg: number } | undefined;
  onRemove: () => void;
  onMove: (to: number) => void;
}) {
  const sets = useFieldArray({ control, name: `exercises.${index}.sets` });
  const exErrors = errors.exercises?.[index];

  return (
    <Card role="group" aria-label={name}>
      <CardHeader className="flex flex-row items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <CardTitle className="truncate">{name}</CardTitle>
          <p className="text-[13px] text-muted-foreground">{group}</p>
        </div>
        <div className="flex gap-0.5">
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp /></Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown /></Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${name}`} className="text-muted-foreground hover:text-destructive" onClick={onRemove}><Trash2 /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-[3rem_1fr_1fr_2.25rem] items-center gap-2 px-1 text-xs font-medium text-muted-foreground uppercase">
          <span>Set</span>
          <span>Reps</span>
          <span>Weight (kg)</span>
          <span />
        </div>
        {sets.fields.map((s, j) => {
          const setErr = exErrors?.sets?.[j];
          return (
            <div key={s.id} className="space-y-1">
              <div className="grid grid-cols-[3rem_1fr_1fr_2.25rem] items-center gap-2">
                <span className="grid h-11 place-items-center rounded-xl bg-muted text-sm font-semibold tabular-nums">{j + 1}</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  aria-label={`${name} set ${j + 1} reps`}
                  aria-invalid={!!setErr?.reps}
                  {...register(`exercises.${index}.sets.${j}.reps`, { valueAsNumber: true })}
                />
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  aria-label={`${name} set ${j + 1} weight in kg`}
                  aria-invalid={!!setErr?.weightKg}
                  {...register(`exercises.${index}.sets.${j}.weightKg`, { valueAsNumber: true })}
                />
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove set ${j + 1}`} disabled={sets.fields.length === 1} onClick={() => sets.remove(j)}>
                  <X />
                </Button>
              </div>
              {setErr?.reps?.message || setErr?.weightKg?.message ? (
                <p className="pl-14 text-[13px] text-destructive">{setErr?.reps?.message ?? setErr?.weightKg?.message}</p>
              ) : null}
            </div>
          );
        })}
        {typeof exErrors?.sets?.message === "string" ? <p className="text-[13px] text-destructive">{exErrors.sets.message}</p> : null}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={sets.fields.length >= 20}
          onClick={() => {
            // New sets copy the previous one, which is usually what you did next.
            const last = lastSetOf(sets.fields.length - 1);
            sets.append(last ? { reps: last.reps, weightKg: last.weightKg } : { reps: 8, weightKg: 0 });
          }}
        >
          <Copy /> Add set
        </Button>
        <p className="text-xs text-muted-foreground">Use 0 kg for bodyweight exercises.</p>
      </CardContent>
    </Card>
  );
}
