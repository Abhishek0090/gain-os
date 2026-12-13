import { z } from "zod";
import { DietType, FoodCategory, MealType, QuantityUnit, ServingBasis } from "@/lib/generated/prisma/enums";

const amount = (label: string, max: number) =>
  z.coerce
    .number<number>({ error: `Enter ${label}` })
    .refine(Number.isFinite, `Enter ${label}`)
    .min(0, `${label[0].toUpperCase()}${label.slice(1)} can't be negative`)
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} must be at most ${max}`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date");

/** A user's own food. Values refer to the chosen basis (per 100 g/ml or per piece/serving). */
export const customFoodSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a name").max(80, "Keep the name under 80 characters"),
    category: z.enum(FoodCategory, { error: "Choose a category" }),
    dietType: z.enum(DietType, { error: "Choose a diet type" }),
    basis: z.enum(ServingBasis, { error: "Choose what the values refer to" }),
    servingSize: z.coerce
      .number<number>({ error: "Enter a serving size" })
      .refine(Number.isFinite, "Enter a serving size")
      .gt(0, "Serving size must be more than 0")
      .max(5000, "Serving size must be at most 5000"),
    servingLabel: optionalText(60),
    calories: amount("calories", 5000),
    proteinG: amount("protein", 1000),
    carbsG: amount("carbs", 1000),
    fatG: amount("fat", 1000),
    // Optional: an empty input, null or a missing key all mean "not entered".
    fiberG: z.preprocess((v) => (v === "" || v === null ? undefined : v), amount("fibre", 1000).optional()),
    source: optionalText(120),
  })
  .superRefine((v, ctx) => {
    const per100 = v.basis === "PER_100G" || v.basis === "PER_100ML";
    if (per100 && v.proteinG + v.carbsG + v.fatG > 100) {
      ctx.addIssue({ code: "custom", path: ["proteinG"], message: "Protein, carbs and fat can't add up to more than 100 g per 100 g" });
    }
    if (!per100 && v.proteinG + v.carbsG + v.fatG > v.servingSize) {
      ctx.addIssue({ code: "custom", path: ["proteinG"], message: "Macros can't weigh more than the serving itself" });
    }
  });

export type CustomFoodInput = z.input<typeof customFoodSchema>;
export type CustomFoodValues = z.output<typeof customFoodSchema>;

const quantity = z.coerce
  .number<number>({ error: "Enter a quantity" })
  .refine(Number.isFinite, "Enter a quantity")
  .gt(0, "Quantity must be more than 0")
  .max(5000, "Quantity must be at most 5000");

export const addFoodEntrySchema = z.object({
  date: dateKeySchema,
  mealType: z.enum(MealType, { error: "Choose a meal" }),
  foodId: z.string().min(1, "Choose a food").max(64),
  quantity,
  unit: z.enum(QuantityUnit, { error: "Choose a unit" }),
});

export type AddFoodEntryInput = z.input<typeof addFoodEntrySchema>;
export type AddFoodEntryValues = z.output<typeof addFoodEntrySchema>;

export const updateFoodEntrySchema = z.object({
  entryId: z.string().min(1).max(64),
  mealType: z.enum(MealType, { error: "Choose a meal" }),
  quantity,
  unit: z.enum(QuantityUnit, { error: "Choose a unit" }),
});

export type UpdateFoodEntryInput = z.input<typeof updateFoodEntrySchema>;
export type UpdateFoodEntryValues = z.output<typeof updateFoodEntrySchema>;

export const foodSearchSchema = z.object({
  q: z.string().trim().max(80).catch(""),
  category: z.enum(FoodCategory).optional().catch(undefined),
  scope: z.enum(["all", "mine"]).catch("all"),
  page: z.coerce.number<number>().int().min(1).max(1000).catch(1),
});

export type FoodSearchParams = z.output<typeof foodSearchSchema>;
