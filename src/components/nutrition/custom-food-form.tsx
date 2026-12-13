"use client";

import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { createCustomFoodAction, updateCustomFoodAction } from "@/actions/foods";
import { customFoodSchema, type CustomFoodInput, type CustomFoodValues } from "@/lib/validations/food";
import { BASIS_OPTIONS, CATEGORY_LABELS, DIET_TYPE_LABELS } from "@/lib/config/food";
import { caloriesFromMacros } from "@/lib/services/nutrition-calc";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { FoodDTO } from "@/types/food";

const EMPTY: CustomFoodInput = {
  name: "",
  category: "OTHER",
  dietType: "VEG",
  basis: "PER_100G",
  servingSize: 100,
  servingLabel: "",
  calories: undefined as unknown as number,
  proteinG: undefined as unknown as number,
  carbsG: undefined as unknown as number,
  fatG: undefined as unknown as number,
  fiberG: undefined,
  source: "",
};

export function foodToFormValues(f: FoodDTO): CustomFoodInput {
  return {
    name: f.name,
    category: f.category,
    dietType: f.dietType,
    basis: f.basis,
    servingSize: f.servingSize,
    servingLabel: f.servingLabel ?? "",
    calories: f.calories,
    proteinG: f.proteinG,
    carbsG: f.carbsG,
    fatG: f.fatG,
    fiberG: f.fiberG ?? undefined,
    source: f.source ?? "",
  };
}

export function CustomFoodForm({
  foodId,
  defaults,
  initialName,
  onSaved,
  submitLabel = "Save food",
}: {
  /** Present when editing an existing custom food. */
  foodId?: string;
  defaults?: CustomFoodInput;
  initialName?: string;
  onSaved?: (food: FoodDTO) => void;
  submitLabel?: string;
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<CustomFoodInput, unknown, CustomFoodValues>({
    resolver: zodResolver(customFoodSchema),
    defaultValues: defaults ?? { ...EMPTY, name: initialName ?? "" },
  });
  const { errors } = form.formState;
  const [basis, calories, proteinG, carbsG, fatG] = useWatch({
    control: form.control,
    name: ["basis", "calories", "proteinG", "carbsG", "fatG"],
  });
  const per100 = basis === "PER_100G" || basis === "PER_100ML";
  const unit = basis === "PER_100ML" ? "ml" : "g";

  // Soft check only: labels round, and fibre/alcohol/polyols shift the numbers.
  const implied = caloriesFromMacros({ proteinG: Number(proteinG) || 0, carbsG: Number(carbsG) || 0, fatG: Number(fatG) || 0 });
  const cal = Number(calories);
  const mismatch = cal > 0 && implied > 0 && Math.abs(implied - cal) / cal > 0.25;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = foodId ? await updateCustomFoodAction(foodId, values) : await createCustomFoodAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      onSaved?.(res.data);
    });
  });

  const numberField = (name: "calories" | "proteinG" | "carbsG" | "fatG" | "fiberG" | "servingSize", label: string, suffix: string, optional = false) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`cf-${name}`}>
        {label} <span className="font-normal text-muted-foreground">({suffix}{optional ? ", optional" : ""})</span>
      </FieldLabel>
      <Input
        id={`cf-${name}`}
        type="number"
        inputMode="decimal"
        step="any"
        min={0}
        aria-invalid={!!errors[name]}
        {...form.register(name, { setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)) })}
      />
      <FieldError errors={[errors[name]]} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="cf-name">Food name</FieldLabel>
          <Input id="cf-name" placeholder="e.g. Homemade poha" aria-invalid={!!errors.name} {...form.register("name")} />
          <FieldError errors={[errors.name]} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="cf-category">Category</FieldLabel>
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="cf-category" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="cf-diet">Diet type</FieldLabel>
            <Controller
              control={form.control}
              name="dietType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="cf-diet" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(DIET_TYPE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="cf-basis">Values are</FieldLabel>
            <Controller
              control={form.control}
              name="basis"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="cf-basis" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BASIS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldDescription>{BASIS_OPTIONS.find((o) => o.value === basis)?.hint}</FieldDescription>
          </Field>
          {numberField("servingSize", per100 ? "Usual portion" : basis === "PER_PIECE" ? "Weight of one piece" : "Weight of one serving", unit)}
        </div>

        <Field data-invalid={!!errors.servingLabel}>
          <FieldLabel htmlFor="cf-label">Portion name <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
          <Input id="cf-label" placeholder="e.g. 1 plate (180 g)" {...form.register("servingLabel")} />
          <FieldError errors={[errors.servingLabel]} />
        </Field>

        <div>
          <p className="mb-3 text-sm font-medium">
            Nutrition {per100 ? `per 100 ${unit}` : basis === "PER_PIECE" ? "per piece" : "per serving"}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {numberField("calories", "Calories", "kcal")}
            {numberField("proteinG", "Protein", "g")}
            {numberField("carbsG", "Carbs", "g")}
            {numberField("fatG", "Fat", "g")}
            {numberField("fiberG", "Fibre", "g", true)}
          </div>
          {mismatch ? (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2 text-[13px] text-foreground">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              The macros add up to about {Math.round(implied)} kcal, not {Math.round(cal)}. Check the label; you can still save.
            </p>
          ) : null}
        </div>

        <Field data-invalid={!!errors.source}>
          <FieldLabel htmlFor="cf-source">Where the values came from <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
          <Input id="cf-source" placeholder="e.g. Pack label, brand name" {...form.register("source")} />
          <FieldError errors={[errors.source]} />
        </Field>
      </FieldGroup>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} {submitLabel}
        </Button>
      </div>
    </form>
  );
}
