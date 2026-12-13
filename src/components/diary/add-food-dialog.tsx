"use client";

import { useState, useTransition, type ReactNode } from "react";
import { ArrowLeft, History, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { addFoodEntryAction } from "@/actions/diary";
import { useFoodSearch } from "@/hooks/use-food-search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DietMark, FoodBadges } from "@/components/nutrition/food-badges";
import { CustomFoodForm } from "@/components/nutrition/custom-food-form";
import { BASIS_LABELS } from "@/lib/services/nutrition-calc";
import { DIET_TYPE_LABELS, MEAL_LABELS } from "@/lib/config/food";
import { formatNumber } from "@/lib/format";
import type { MealType } from "@/lib/generated/prisma/enums";
import type { FoodDTO } from "@/types/food";
import { defaultPortion, parseQuantity, PortionFields, type PortionState } from "./portion-fields";

type Step = "search" | "amount" | "create";

export function AddFoodDialog({ dateKey, mealType, trigger }: { dateKey: string; mealType: MealType; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("search");
  const [query, setQuery] = useState("");
  const [food, setFood] = useState<FoodDTO | null>(null);
  const [portion, setPortion] = useState<PortionState>({ quantity: "", unit: "G", mealType });
  const [errors, setErrors] = useState<Partial<Record<"quantity" | "unit" | "mealType", string>>>({});
  const [pending, startTransition] = useTransition();
  const search = useFoodSearch(query, open && step === "search");

  const reset = () => {
    setStep("search");
    setQuery("");
    setFood(null);
    setErrors({});
  };

  const choose = (f: FoodDTO) => {
    setFood(f);
    setPortion({ ...defaultPortion(f), mealType: portion.mealType });
    setErrors({});
    setStep("amount");
  };

  const submit = (keepOpen: boolean) => {
    if (!food) return;
    const quantity = parseQuantity(portion.quantity);
    if (!quantity) {
      setErrors({ quantity: "Enter a quantity between 0 and 5000" });
      return;
    }
    startTransition(async () => {
      const res = await addFoodEntryAction({ date: dateKey, mealType: portion.mealType, foodId: food.id, quantity, unit: portion.unit });
      if (!res.ok) {
        toast.error(res.error);
        setErrors(Object.fromEntries(Object.entries(res.fieldErrors ?? {}).map(([k, v]) => [k, v?.[0]])));
        return;
      }
      toast.success(`${food.name} added to ${MEAL_LABELS[portion.mealType].toLowerCase()}`);
      if (keepOpen) reset();
      else setOpen(false);
    });
  };

  const results = search.data?.items ?? [];
  const recent = search.data?.recent ?? [];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setPortion((p) => ({ ...p, mealType }));
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {step === "create" ? "Add a custom food" : step === "amount" && food ? food.name : `Add food to ${MEAL_LABELS[portion.mealType].toLowerCase()}`}
          </DialogTitle>
          <DialogDescription>
            {step === "search" && "Search the food database or your own foods."}
            {step === "amount" && food && `Values ${BASIS_LABELS[food.basis]}: ${formatNumber(food.calories)} kcal, ${formatNumber(food.proteinG, 1)} g protein.`}
            {step === "create" && "Enter values from the pack label or your recipe. It will be saved to your foods."}
          </DialogDescription>
        </DialogHeader>

        {step === "search" ? (
          <div className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search, e.g. roti, paneer, milk"
                aria-label="Search foods"
                className="pl-10"
              />
              {search.loading ? <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Searching" /> : null}
            </div>

            {search.error ? <p className="text-sm text-destructive" role="alert">{search.error}</p> : null}

            {!query && recent.length > 0 ? (
              <section aria-label="Recently logged">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase"><History className="size-3.5" aria-hidden /> Recent</p>
                <FoodOptions foods={recent} onChoose={choose} />
              </section>
            ) : null}

            {search.data ? (
              <section aria-label="Search results">
                {!query && recent.length > 0 ? <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase">All foods</p> : null}
                {results.length > 0 ? (
                  <FoodOptions foods={results} onChoose={choose} />
                ) : (
                  <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                    No foods match &ldquo;{query}&rdquo;.
                  </p>
                )}
                {search.data.total > results.length ? (
                  <p className="mt-2 text-xs text-muted-foreground">Showing {results.length} of {search.data.total}. Type more to narrow it down.</p>
                ) : null}
              </section>
            ) : null}

            <Button variant="outline" className="w-full" onClick={() => setStep("create")}>
              <Plus /> {query ? `Create "${query}" as a custom food` : "Create a custom food"}
            </Button>
          </div>
        ) : null}

        {step === "amount" && food ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(false);
            }}
            noValidate
            className="space-y-6"
          >
            <PortionFields food={food} value={portion} onChange={setPortion} errors={errors} />
            <DialogFooter className="sm:justify-between">
              <Button type="button" variant="ghost" onClick={() => setStep("search")}>
                <ArrowLeft /> Back
              </Button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button type="button" variant="outline" disabled={pending} onClick={() => submit(true)}>
                  Add and log another
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? <Loader2 className="animate-spin" /> : <Plus />} Add to diary
                </Button>
              </div>
            </DialogFooter>
          </form>
        ) : null}

        {step === "create" ? (
          <div className="space-y-4">
            <Button variant="ghost" size="sm" onClick={() => setStep("search")}>
              <ArrowLeft /> Back to search
            </Button>
            <CustomFoodForm initialName={query} submitLabel="Save and continue" onSaved={choose} />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function FoodOptions({ foods, onChoose }: { foods: FoodDTO[]; onChoose: (f: FoodDTO) => void }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border">
      {foods.map((f) => (
        <li key={f.id}>
          <button
            type="button"
            onClick={() => onChoose(f)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
          >
            <DietMark dietType={f.dietType} decorative />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium">
                {f.name}
                <span className="sr-only"> ({DIET_TYPE_LABELS[f.dietType].toLowerCase()})</span>
              </span>
              <span className="block text-[13px] text-muted-foreground tabular-nums">
                {formatNumber(f.calories)} kcal · {formatNumber(f.proteinG, 1)} g protein {BASIS_LABELS[f.basis]}
              </span>
            </span>
            {f.isCustom ? <FoodBadges verified={f.verified} isCustom source={f.source} /> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
