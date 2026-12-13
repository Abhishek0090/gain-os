"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { MacroLine } from "@/components/nutrition/macro-line";
import { MEAL_LABELS, MEAL_ORDER } from "@/lib/config/food";
import { computeNutrition, UNIT_LABELS, UNITS_FOR_BASIS, type FoodNutritionBasis } from "@/lib/services/nutrition-calc";
import { formatNumber } from "@/lib/format";
import type { MealType, QuantityUnit } from "@/lib/generated/prisma/enums";

export type PortionFood = FoodNutritionBasis & { servingLabel: string | null };

export type PortionState = { quantity: string; unit: QuantityUnit; mealType: MealType };

/** Sensible starting amount: one usual portion. */
export function defaultPortion(food: PortionFood): Pick<PortionState, "quantity" | "unit"> {
  if (food.basis === "PER_100G" || food.basis === "PER_100ML") {
    return { quantity: String(food.servingSize), unit: food.basis === "PER_100ML" ? "ML" : "G" };
  }
  return { quantity: "1", unit: food.basis === "PER_PIECE" ? "PIECE" : "SERVING" };
}

export function unitLabel(food: PortionFood, unit: QuantityUnit) {
  if (unit === "SERVING" || unit === "PIECE") {
    const size = `${formatNumber(food.servingSize)} ${food.basis === "PER_100ML" ? "ml" : "g"}`;
    return food.servingLabel ? `${UNIT_LABELS[unit]} · ${food.servingLabel}` : `${UNIT_LABELS[unit]} (${size})`;
  }
  return UNIT_LABELS[unit];
}

export function parseQuantity(q: string): number | null {
  const n = Number(q);
  return Number.isFinite(n) && n > 0 && n <= 5000 ? n : null;
}

/** Quantity, unit and meal inputs with a live nutrition preview computed by the same code the server uses. */
export function PortionFields({
  food,
  value,
  onChange,
  errors,
}: {
  food: PortionFood;
  value: PortionState;
  onChange: (next: PortionState) => void;
  errors?: Partial<Record<"quantity" | "unit" | "mealType", string>>;
}) {
  const id = useId();
  const qty = parseQuantity(value.quantity);
  const preview = qty ? computeNutrition(food, qty, value.unit) : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_1.4fr]">
        <Field data-invalid={!!errors?.quantity}>
          <FieldLabel htmlFor={`${id}-qty`}>Quantity</FieldLabel>
          <Input
            id={`${id}-qty`}
            type="number"
            inputMode="decimal"
            step="any"
            min={0}
            value={value.quantity}
            onChange={(e) => onChange({ ...value, quantity: e.target.value })}
            aria-invalid={!!errors?.quantity}
          />
          <FieldError>{errors?.quantity}</FieldError>
        </Field>
        <Field data-invalid={!!errors?.unit}>
          <FieldLabel htmlFor={`${id}-unit`}>Unit</FieldLabel>
          <Select
            value={value.unit}
            onValueChange={(u) => {
              const unit = u as QuantityUnit;
              // Keep the same amount of food when switching between grams and portions.
              const grams = qty ? (value.unit === "G" || value.unit === "ML" ? qty : qty * food.servingSize) : null;
              const quantity = grams === null ? value.quantity : unit === "G" || unit === "ML" ? String(Math.round(grams)) : String(Math.round((grams / food.servingSize) * 100) / 100);
              onChange({ ...value, unit, quantity });
            }}
          >
            <SelectTrigger id={`${id}-unit`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {UNITS_FOR_BASIS[food.basis].map((u) => <SelectItem key={u} value={u}>{unitLabel(food, u)}</SelectItem>)}
            </SelectContent>
          </Select>
          <FieldError>{errors?.unit}</FieldError>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor={`${id}-meal`}>Meal</FieldLabel>
        <Select value={value.mealType} onValueChange={(m) => onChange({ ...value, mealType: m as MealType })}>
          <SelectTrigger id={`${id}-meal`} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MEAL_ORDER.map((m) => <SelectItem key={m} value={m}>{MEAL_LABELS[m]}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>

      <div className="rounded-2xl bg-muted/50 p-4" aria-live="polite">
        <p className="mb-1.5 text-[13px] text-muted-foreground">
          {preview ? `This portion (${formatNumber(preview.grams)} ${food.basis === "PER_100ML" ? "ml" : "g"})` : "Enter a quantity to see nutrition"}
        </p>
        {preview ? <MacroLine calories={preview.calories} proteinG={preview.proteinG} carbsG={preview.carbsG} fatG={preview.fatG} className="text-sm" /> : null}
      </div>
    </div>
  );
}
