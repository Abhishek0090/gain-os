import { Coffee, Cookie, Moon, Plus, Sun, type LucideIcon } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MacroLine } from "@/components/nutrition/macro-line";
import { UNIT_LABELS } from "@/lib/services/nutrition-calc";
import { formatNumber } from "@/lib/format";
import type { MealType } from "@/lib/generated/prisma/enums";
import type { DayMeal } from "@/lib/services/nutrition";
import { AddFoodDialog } from "./add-food-dialog";
import { EntryActions } from "./entry-actions";

const MEAL_ICONS: Record<MealType, LucideIcon> = { BREAKFAST: Coffee, LUNCH: Sun, SNACK: Cookie, DINNER: Moon };

export function MealSection({ meal, dateKey, canLog }: { meal: DayMeal; dateKey: string; canLog: boolean }) {
  const Icon = MEAL_ICONS[meal.type];
  const empty = meal.items.length === 0;

  return (
    <Card role="region" aria-labelledby={`meal-${meal.type}`}>
      <CardHeader>
        <CardTitle id={`meal-${meal.type}`} className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Icon className="size-5" aria-hidden />
          </span>
          {meal.label}
        </CardTitle>
        <CardDescription className="pl-[3.25rem] tabular-nums">
          {empty ? "Nothing logged" : `${formatNumber(meal.totals.calories)} kcal · ${formatNumber(meal.totals.proteinG, 1)} g protein`}
        </CardDescription>
        {canLog ? (
          <CardAction>
            <AddFoodDialog
              dateKey={dateKey}
              mealType={meal.type}
              trigger={
                <Button variant="outline" size="sm" aria-label={`Add food to ${meal.label}`}>
                  <Plus /> Add food
                </Button>
              }
            />
          </CardAction>
        ) : null}
      </CardHeader>
      {!empty ? (
        <CardContent>
          <ul className="divide-y rounded-2xl border">
            {meal.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-[15px] font-medium">
                    {item.name}
                    <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                      {formatNumber(item.quantity, 2)} {UNIT_LABELS[item.unit]}
                      {item.unit === "PIECE" || item.unit === "SERVING" ? ` (${formatNumber(item.grams)} g)` : ""}
                    </span>
                  </p>
                  <MacroLine calories={item.calories} proteinG={item.proteinG} carbsG={item.carbsG} fatG={item.fatG} />
                </div>
                <EntryActions entry={item} mealType={meal.type} />
              </li>
            ))}
          </ul>
        </CardContent>
      ) : null}
    </Card>
  );
}
