import { z } from "zod";
import { MuscleGroup } from "@/lib/generated/prisma/enums";

const int = (label: string, min: number, max: number) =>
  z.coerce
    .number<number>({ error: `Enter ${label}` })
    .refine(Number.isFinite, `Enter ${label}`)
    .int(`Use a whole number for ${label}`)
    .min(min, `${label[0].toUpperCase()}${label.slice(1)} must be at least ${min}`)
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} must be at most ${max}`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

const id = z.string().min(1).max(64);

export const setSchema = z.object({
  reps: int("reps", 1, 1000),
  weightKg: z.coerce
    .number<number>({ error: "Enter a weight (0 for bodyweight)" })
    .refine(Number.isFinite, "Enter a weight (0 for bodyweight)")
    .min(0, "Weight can't be negative")
    .max(1000, "Weight must be at most 1000 kg"),
});

export const workoutSchema = z.object({
  name: z.string().trim().min(1, "Name this workout").max(80, "Keep the name under 80 characters"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  durationMin: z.preprocess((v) => (v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? undefined : v), int("duration", 1, 600).optional()),
  notes: optionalText(500),
  planId: id.optional().nullable(),
  exercises: z
    .array(z.object({ exerciseId: id, sets: z.array(setSchema).min(1, "Add at least one set").max(20, "Up to 20 sets per exercise") }))
    .min(1, "Add at least one exercise")
    .max(30, "Up to 30 exercises per workout"),
});

export type WorkoutInput = z.input<typeof workoutSchema>;
export type WorkoutValues = z.output<typeof workoutSchema>;

export const planSchema = z.object({
  name: z.string().trim().min(1, "Name this plan").max(80, "Keep the name under 80 characters"),
  description: optionalText(300),
  exercises: z
    .array(z.object({ exerciseId: id, targetSets: int("sets", 1, 20), targetReps: int("reps", 1, 100) }))
    .min(1, "Add at least one exercise")
    .max(30, "Up to 30 exercises per plan"),
});

export type PlanInput = z.input<typeof planSchema>;
export type PlanValues = z.output<typeof planSchema>;

export const exerciseSchema = z.object({
  name: z.string().trim().min(2, "Enter an exercise name").max(60, "Keep the name under 60 characters"),
  muscleGroup: z.enum(MuscleGroup, { error: "Choose a muscle group" }),
});

export type ExerciseValues = z.output<typeof exerciseSchema>;
