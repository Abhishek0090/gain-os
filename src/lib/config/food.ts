import { MealType, type DietType, type FoodCategory, type ServingBasis } from "@/lib/generated/prisma/enums";

/** Client-safe labels and options for the nutrition module. */

export const MEAL_ORDER: MealType[] = [MealType.BREAKFAST, MealType.LUNCH, MealType.SNACK, MealType.DINNER];

export const MEAL_LABELS: Record<MealType, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  SNACK: "Evening snacks",
  DINNER: "Dinner",
};

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  DAIRY: "Dairy",
  GRAINS: "Grains & cereals",
  PULSES: "Pulses & legumes",
  PROTEIN: "Protein foods",
  FRUITS: "Fruits",
  VEGETABLES: "Vegetables",
  NUTS_SEEDS: "Nuts & seeds",
  MEAT_EGGS: "Meat & eggs",
  SUPPLEMENTS: "Supplements",
  SNACKS: "Snacks",
  BEVERAGES: "Beverages",
  OTHER: "Other",
};

export const DIET_TYPE_LABELS: Record<DietType, string> = { VEG: "Vegetarian", EGG: "Contains egg", NON_VEG: "Non-vegetarian" };

export const BASIS_OPTIONS: { value: ServingBasis; label: string; hint: string }[] = [
  { value: "PER_100G", label: "Per 100 g", hint: "Values from a label's per-100 g column" },
  { value: "PER_100ML", label: "Per 100 ml", hint: "Liquids such as milk or shakes" },
  { value: "PER_PIECE", label: "Per piece", hint: "One roti, one egg, one biscuit" },
  { value: "PER_SERVING", label: "Per serving", hint: "One scoop, one bowl, one packet" },
];
