"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link2, Link2Off, Loader2, Save, Search } from "lucide-react";
import { toast } from "sonner";
import { createPurchaseAction, updatePurchaseAction } from "@/actions/budget";
import { purchaseSchema, type PurchaseInput, type PurchaseValues } from "@/lib/validations/budget";
import { CATEGORY_LABELS } from "@/lib/config/food";
import { purchaseValue } from "@/lib/services/budget-calc";
import { UNIT_LABELS, UNITS_FOR_BASIS, type FoodNutritionBasis } from "@/lib/services/nutrition-calc";
import { formatCurrency, formatNumber } from "@/lib/format";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { useFoodSearch } from "@/hooks/use-food-search";
import type { FoodCategory, QuantityUnit } from "@/lib/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";

export type LinkedFood = FoodNutritionBasis & { id: string; name: string; servingLabel: string | null; category?: FoodCategory };

const ALL_UNITS: QuantityUnit[] = ["G", "ML", "PIECE", "SERVING"];

export function PurchaseDialog({
  trigger,
  currency,
  todayKey,
  purchase,
}: {
  trigger: ReactNode;
  currency: string;
  todayKey: string;
  /** Present when editing. */
  purchase?: { id: string; values: PurchaseInput; food: LinkedFood | null };
}) {
  const [open, setOpen] = useState(false);
  const [food, setFood] = useState<LinkedFood | null>(purchase?.food ?? null);
  const [linking, setLinking] = useState(false);
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const search = useFoodSearch(query, open && linking);

  const defaults: PurchaseInput = purchase?.values ?? {
    productName: "",
    category: "OTHER",
    quantity: 1,
    unit: "G",
    price: undefined as unknown as number,
    purchasedOn: todayKey,
    foodId: null,
    notes: "",
  };
  const form = useForm<PurchaseInput, unknown, PurchaseValues>({ resolver: zodResolver(purchaseSchema), defaultValues: defaults });
  const { errors } = form.formState;
  const [quantity, unit, price] = useWatch({ control: form.control, name: ["quantity", "unit", "price"] });

  const units = food ? UNITS_FOR_BASIS[food.basis] : ALL_UNITS;
  const value = food ? purchaseValue(food, Number(quantity), unit as QuantityUnit, Number(price)) : null;

  const link = (f: LinkedFood) => {
    setFood(f);
    setLinking(false);
    form.setValue("foodId", f.id);
    if (!form.getValues("productName")) form.setValue("productName", f.name);
    if (f.category) form.setValue("category", f.category);
    // Switch to the food's natural unit (pieces for eggs, ml for milk) so the quantity means what people expect.
    form.setValue("unit", UNITS_FOR_BASIS[f.basis][0]);
  };

  const unlink = () => {
    setFood(null);
    form.setValue("foodId", null);
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = purchase ? await updatePurchaseAction(purchase.id, values) : await createPurchaseAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      setOpen(false);
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          form.reset(defaults);
          setFood(purchase?.food ?? null);
          setLinking(false);
          setQuery("");
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{purchase ? "Edit purchase" : "Add a food purchase"}</DialogTitle>
          <DialogDescription>Link it to a food to see cost per serving and per gram of protein.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <FieldGroup>
            <div className="rounded-2xl border p-4">
              {food ? (
                <div className="flex items-center gap-3">
                  <Link2 className="size-4 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">Linked to {food.name}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {formatNumber(food.proteinG, 1)} g protein {food.basis === "PER_100G" ? "per 100 g" : food.basis === "PER_100ML" ? "per 100 ml" : food.basis === "PER_PIECE" ? "per piece" : "per serving"}
                    </p>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={unlink}><Link2Off /> Unlink</Button>
                </div>
              ) : linking ? (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search foods" aria-label="Search foods to link" className="pl-10" />
                  </div>
                  <ul className="max-h-48 divide-y overflow-y-auto rounded-xl border">
                    {(search.data?.items ?? []).map((f) => (
                      <li key={f.id}>
                        <button
                          type="button"
                          className="w-full px-3 py-2 text-left text-sm hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                          onClick={() => link({ ...f, category: f.category })}
                        >
                          {f.name}
                        </button>
                      </li>
                    ))}
                    {search.data && search.data.items.length === 0 ? <li className="px-3 py-2 text-sm text-muted-foreground">No foods match.</li> : null}
                  </ul>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setLinking(false)}>Cancel</Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] text-muted-foreground">Not linked to a food. Spending still counts; value figures need a link.</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => setLinking(true)}><Link2 /> Link a food</Button>
                </div>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.productName}>
                <FieldLabel htmlFor="pu-name">Product</FieldLabel>
                <Input id="pu-name" placeholder="e.g. Amul paneer 200 g" aria-invalid={!!errors.productName} {...form.register("productName")} />
                <FieldError errors={[errors.productName]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="pu-category">Category</FieldLabel>
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="pu-category" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(CATEGORY_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <Field data-invalid={!!errors.quantity}>
                <FieldLabel htmlFor="pu-qty">Quantity</FieldLabel>
                <Input id="pu-qty" type="number" inputMode="decimal" step="any" min={0} aria-invalid={!!errors.quantity} {...form.register("quantity", { valueAsNumber: true })} />
                <FieldError errors={[errors.quantity]} />
              </Field>
              <Field data-invalid={!!errors.unit}>
                <FieldLabel htmlFor="pu-unit">Unit</FieldLabel>
                <Controller
                  control={form.control}
                  name="unit"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="pu-unit" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {units.map((u) => (
                          <SelectItem key={u} value={u}>
                            {(u === "PIECE" || u === "SERVING") && food?.servingLabel ? `${UNIT_LABELS[u]} (${food.servingLabel})` : UNIT_LABELS[u]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field data-invalid={!!errors.price}>
                <FieldLabel htmlFor="pu-price">Price ({currency})</FieldLabel>
                <Input id="pu-price" type="number" inputMode="decimal" step="any" min={0} aria-invalid={!!errors.price} {...form.register("price", { valueAsNumber: true })} />
                <FieldError errors={[errors.price]} />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.purchasedOn}>
                <FieldLabel htmlFor="pu-date">Date</FieldLabel>
                <Input id="pu-date" type="date" max={todayKey} aria-invalid={!!errors.purchasedOn} {...form.register("purchasedOn")} />
                <FieldError errors={[errors.purchasedOn]} />
              </Field>
              <Field data-invalid={!!errors.notes}>
                <FieldLabel htmlFor="pu-notes">Notes <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
                <Input id="pu-notes" placeholder="e.g. weekly market" {...form.register("notes")} />
                <FieldError errors={[errors.notes]} />
              </Field>
            </div>

            {food ? (
              <div className="rounded-2xl bg-muted/50 px-4 py-3 text-sm" aria-live="polite">
                {value ? (
                  <p className="tabular-nums">
                    <span className="font-semibold">{formatCurrency(value.costPerServing, currency, 2)}</span> per serving ({formatNumber(value.servings, 1)} servings)
                    {value.costPerGramProtein !== null ? (
                      <>
                        {" · "}
                        <span className="font-semibold">{formatCurrency(value.costPerGramProtein, currency, 2)}</span> per g protein ({formatNumber(value.proteinG)} g total)
                      </>
                    ) : null}
                  </p>
                ) : (
                  <p className="text-muted-foreground">Enter a quantity and price to see value.</p>
                )}
                <FieldDescription className="mt-1">Uses the linked food&apos;s reference values, so treat it as an estimate.</FieldDescription>
              </div>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Save />} {purchase ? "Save changes" : "Add purchase"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
