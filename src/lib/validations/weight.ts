import { z } from "zod";

export const weightEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  weightKg: z.coerce
    .number<number>({ error: "Enter your weight" })
    .refine(Number.isFinite, "Enter your weight")
    .min(25, "Weight must be at least 25 kg")
    .max(300, "Weight must be 300 kg or less"),
  note: z
    .string()
    .trim()
    .max(200, "Keep notes under 200 characters")
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type WeightEntryInput = z.input<typeof weightEntrySchema>;
export type WeightEntryValues = z.output<typeof weightEntrySchema>;

export const updateWeightEntrySchema = weightEntrySchema.extend({ entryId: z.string().min(1).max(64) });

export type UpdateWeightEntryValues = z.output<typeof updateWeightEntrySchema>;
