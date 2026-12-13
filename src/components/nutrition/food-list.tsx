import { ExternalLink, SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { CATEGORY_LABELS } from "@/lib/config/food";
import { BASIS_LABELS, computeNutrition } from "@/lib/services/nutrition-calc";
import { formatNumber } from "@/lib/format";
import type { FoodDTO } from "@/types/food";
import { DietMark, FoodBadges } from "./food-badges";
import { MacroLine } from "./macro-line";
import { FoodRowActions } from "./food-row-actions";

function portionNutrition(f: FoodDTO) {
  const unit = f.basis === "PER_100G" || f.basis === "PER_100ML" ? "SERVING" : f.basis === "PER_PIECE" ? "PIECE" : "SERVING";
  return computeNutrition(f, 1, unit);
}

export function FoodList({ foods, emptyHint }: { foods: FoodDTO[]; emptyHint: string }) {
  if (foods.length === 0) {
    return <EmptyState icon={SearchX} title="No foods found" description={emptyHint} />;
  }

  return (
    <ul className="divide-y rounded-3xl border bg-card">
      {foods.map((f) => {
        const per100 = f.basis === "PER_100G" || f.basis === "PER_100ML";
        const portion = portionNutrition(f);
        return (
          <li key={f.id} className="flex flex-col gap-4 p-5 transition-colors hover:bg-muted/30 md:flex-row md:items-center">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <DietMark dietType={f.dietType} />
                <p className="text-[15px] font-semibold">{f.name}</p>
                <FoodBadges verified={f.verified} isCustom={f.isCustom} source={f.source} />
              </div>
              <p className="text-[13px] text-muted-foreground">
                {CATEGORY_LABELS[f.category]}
                {f.source ? (
                  <>
                    {" · "}
                    {f.sourceUrl ? (
                      <a href={f.sourceUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 underline-offset-2 hover:text-foreground hover:underline">
                        {f.source} <ExternalLink className="size-3" aria-hidden />
                      </a>
                    ) : (
                      f.source
                    )}
                  </>
                ) : null}
              </p>
            </div>

            <div className="grid gap-1.5 md:w-80">
              <p className="text-xs font-medium text-muted-foreground uppercase">{BASIS_LABELS[f.basis]}</p>
              <MacroLine calories={f.calories} proteinG={f.proteinG} carbsG={f.carbsG} fatG={f.fatG} />
            </div>

            <div className="grid gap-1.5 md:w-72">
              <p className="text-xs font-medium text-muted-foreground uppercase">
                {f.servingLabel ?? (per100 ? `${formatNumber(f.servingSize)} ${f.basis === "PER_100ML" ? "ml" : "g"}` : "1 portion")}
              </p>
              <MacroLine calories={portion.calories} proteinG={portion.proteinG} carbsG={portion.carbsG} fatG={portion.fatG} />
            </div>

            <div className="flex w-20 justify-end">{f.isCustom ? <FoodRowActions food={f} /> : null}</div>
          </li>
        );
      })}
    </ul>
  );
}
