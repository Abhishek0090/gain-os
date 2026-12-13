import type { DietType, FoodCategory, ServingBasis } from "@/lib/generated/prisma/enums";

/** Food as sent to the browser: plain values, ownership as a flag rather than the owner's id. */
export type FoodDTO = {
  id: string;
  name: string;
  category: FoodCategory;
  dietType: DietType;
  basis: ServingBasis;
  servingSize: number;
  servingLabel: string | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  source: string | null;
  sourceUrl: string | null;
  verified: boolean;
  isCustom: boolean;
};

export type FoodPage = { items: FoodDTO[]; total: number; page: number; pageSize: number; pageCount: number };
