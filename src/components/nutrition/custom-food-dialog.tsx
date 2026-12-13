"use client";

import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CustomFoodForm, foodToFormValues } from "./custom-food-form";
import type { FoodDTO } from "@/types/food";

export function CustomFoodDialog({ trigger, food }: { trigger: ReactNode; food?: FoodDTO }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{food ? `Edit ${food.name}` : "Add a custom food"}</DialogTitle>
          <DialogDescription>
            {food
              ? "Changes apply to future entries. Food you already logged keeps its original values."
              : "Copy the values from the pack label or your own recipe. Only you can see your foods."}
          </DialogDescription>
        </DialogHeader>
        <CustomFoodForm
          foodId={food?.id}
          defaults={food ? foodToFormValues(food) : undefined}
          // The Server Action revalidates /nutrition, so the list updates without a manual refresh.
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
