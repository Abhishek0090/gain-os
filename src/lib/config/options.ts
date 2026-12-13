import type { ActivityLevel, DietaryPreference, Gender } from "@/lib/generated/prisma/enums";
import { ACTIVITY_LABELS } from "./nutrition";

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

export const DIET_OPTIONS: { value: DietaryPreference; label: string; description: string }[] = [
  { value: "VEGETARIAN", label: "Vegetarian", description: "No meat, fish or eggs" },
  { value: "EGGETARIAN", label: "Eggetarian", description: "Vegetarian plus eggs" },
  { value: "NON_VEGETARIAN", label: "Non-vegetarian", description: "Includes meat and fish" },
];

export const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = (
  Object.keys(ACTIVITY_LABELS) as ActivityLevel[]
).map((value) => ({ value, label: ACTIVITY_LABELS[value] }));

export const CURRENCY_OPTIONS = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD"] as const;
