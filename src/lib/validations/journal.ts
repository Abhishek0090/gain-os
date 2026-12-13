import { z } from "zod";
import { Tolerance } from "@/lib/generated/prisma/enums";

const scale = (label: string) =>
  z.coerce
    .number<number>({ error: `Rate ${label}` })
    .int(`Rate ${label} from 1 to 5`)
    .min(1, `Rate ${label} from 1 to 5`)
    .max(5, `Rate ${label} from 1 to 5`);

export const journalSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  mealTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time like 08:30"),
  foods: z.string().trim().min(2, "Write what you ate").max(300, "Keep this under 300 characters"),
  appetite: scale("appetite"),
  fullness: scale("fullness"),
  energy: scale("energy"),
  tolerance: z.enum(Tolerance, { error: "Choose how it sat with you" }),
  notes: z
    .string()
    .trim()
    .max(500, "Keep notes under 500 characters")
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type JournalInput = z.input<typeof journalSchema>;
export type JournalValues = z.output<typeof journalSchema>;
