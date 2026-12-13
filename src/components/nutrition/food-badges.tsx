import { BadgeCheck, CircleAlert, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DIET_TYPE_LABELS } from "@/lib/config/food";
import type { DietType } from "@/lib/generated/prisma/enums";
import { cn } from "@/lib/utils";

/** Indian food-label convention: green square for veg, red for non-veg; egg shown in amber. */
const DIET_COLORS: Record<DietType, string> = {
  VEG: "border-success text-success",
  EGG: "border-warning text-warning",
  NON_VEG: "border-destructive text-destructive",
};

/** Pass `decorative` when the diet type is already announced in nearby text. */
export function DietMark({ dietType, className, decorative }: { dietType: DietType; className?: string; decorative?: boolean }) {
  return (
    <span
      className={cn("inline-grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px]", DIET_COLORS[dietType], className)}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": DIET_TYPE_LABELS[dietType] })}
      title={DIET_TYPE_LABELS[dietType]}
    >
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  );
}

export function FoodBadges({ verified, isCustom, source }: { verified: boolean; isCustom: boolean; source: string | null }) {
  if (isCustom) {
    return (
      <Badge variant="secondary" className="gap-1">
        <UserRound aria-hidden /> Your food
      </Badge>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className={cn("gap-1", verified ? "text-success" : "text-muted-foreground")} tabIndex={0}>
          {verified ? <BadgeCheck aria-hidden /> : <CircleAlert aria-hidden />}
          {verified ? "Verified" : "Reference value"}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        {verified ? "Checked against the source." : "Typical value, not checked for every brand or recipe."}
        {source ? ` Source: ${source}.` : ""}
      </TooltipContent>
    </Tooltip>
  );
}
