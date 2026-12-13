import type { MuscleGroup } from "@/lib/generated/prisma/enums";

/** Client-safe labels for the workout module. */

export const MUSCLE_GROUP_ORDER: MuscleGroup[] = ["CHEST", "BACK", "SHOULDERS", "ARMS", "LEGS", "CORE", "FULL_BODY", "CARDIO"];

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  CHEST: "Chest",
  BACK: "Back",
  SHOULDERS: "Shoulders",
  ARMS: "Arms",
  LEGS: "Legs",
  CORE: "Core",
  FULL_BODY: "Full body",
  CARDIO: "Cardio",
};
