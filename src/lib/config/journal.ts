import type { Tolerance } from "@/lib/generated/prisma/enums";

/** Client-safe labels for the food journal. Wording describes experiences, never conditions. */

export const TOLERANCE_LABELS: Record<Tolerance, string> = { GOOD: "Sat well", OKAY: "Okay", POOR: "Didn't sit well" };

export const TOLERANCE_OPTIONS: { value: Tolerance; label: string; activeClass: string }[] = [
  { value: "GOOD", label: TOLERANCE_LABELS.GOOD, activeClass: "border-success/50 bg-success-soft text-success" },
  { value: "OKAY", label: TOLERANCE_LABELS.OKAY, activeClass: "border-warning/50 bg-warning-soft text-foreground" },
  { value: "POOR", label: TOLERANCE_LABELS.POOR, activeClass: "border-destructive/40 bg-destructive/10 text-destructive" },
];

export const SCALE_HINTS = {
  appetite: "1 = not hungry, 5 = very hungry",
  fullness: "1 = still hungry, 5 = uncomfortably full",
  energy: "1 = sluggish, 5 = energetic",
} as const;

export const TIME_BUCKET_LABELS = {
  morning: "Morning (5-12)",
  afternoon: "Afternoon (12-5)",
  evening: "Evening (5-10)",
  night: "Night (10-5)",
} as const;
