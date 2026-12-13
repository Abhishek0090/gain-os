import { z } from "zod";
import { FoodCategory, QuantityUnit } from "@/lib/generated/prisma/enums";

export const monthKeySchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Pick a month");

const money = (label: string, max: number) =>
  z.coerce
    .number<number>({ error: `Enter ${label}` })
    .refine(Number.isFinite, `Enter ${label}`)
    .min(0, `${label[0].toUpperCase()}${label.slice(1)} can't be negative`)
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} is too large`);

export const purchaseSchema = z.object({
  productName: z.string().trim().min(1, "Enter what you bought").max(80, "Keep the name under 80 characters"),
  category: z.enum(FoodCategory, { error: "Choose a category" }),
  quantity: z.coerce
    .number<number>({ error: "Enter a quantity" })
    .refine(Number.isFinite, "Enter a quantity")
    .gt(0, "Quantity must be more than 0")
    .max(100_000, "Quantity is too large"),
  unit: z.enum(QuantityUnit, { error: "Choose a unit" }),
  price: money("the price", 1_000_000),
  purchasedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  foodId: z.string().min(1).max(64).nullable().optional(),
  notes: z
    .string()
    .trim()
    .max(300, "Keep notes under 300 characters")
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type PurchaseInput = z.input<typeof purchaseSchema>;
export type PurchaseValues = z.output<typeof purchaseSchema>;

export const monthlyBudgetSchema = z.object({ month: monthKeySchema, amount: money("a budget", 10_000_000) });
export type MonthlyBudgetValues = z.output<typeof monthlyBudgetSchema>;

/** "2026-12" -> first day of that month (UTC midnight). */
export function monthStart(key: string): Date {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1));
}

export function monthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}
