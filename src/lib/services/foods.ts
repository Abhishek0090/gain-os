import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { Food, Prisma } from "@/lib/generated/prisma/client";
import type { FoodCategory } from "@/lib/generated/prisma/enums";
import { normalizeFoodName, searchTokens } from "./nutrition-calc";
import type { CustomFoodValues } from "@/lib/validations/food";
import type { FoodDTO, FoodPage } from "@/types/food";

export class FoodNotFoundError extends Error {
  constructor() {
    super("Food not found");
    this.name = "FoodNotFoundError";
  }
}

export function toFoodDTO(f: Food): FoodDTO {
  return {
    id: f.id,
    name: f.name,
    category: f.category,
    dietType: f.dietType,
    basis: f.basis,
    servingSize: f.servingSize,
    servingLabel: f.servingLabel,
    calories: f.calories,
    proteinG: f.proteinG,
    carbsG: f.carbsG,
    fatG: f.fatG,
    fiberG: f.fiberG,
    source: f.source,
    sourceUrl: f.sourceUrl,
    verified: f.verified,
    isCustom: f.userId !== null,
  };
}

/** Shared catalogue foods plus this user's own, never another user's. */
function visibleTo(userId: string): Prisma.FoodWhereInput {
  return { archivedAt: null, OR: [{ userId: null }, { userId }] };
}

export async function searchFoods(
  userId: string,
  opts: { q?: string; category?: FoodCategory; scope?: "all" | "mine"; page?: number; pageSize?: number },
): Promise<FoodPage> {
  const pageSize = Math.min(Math.max(opts.pageSize ?? 20, 1), 50);
  const page = Math.max(opts.page ?? 1, 1);
  const tokens = searchTokens(opts.q ?? "");

  const where: Prisma.FoodWhereInput = {
    AND: [
      opts.scope === "mine" ? { userId, archivedAt: null } : visibleTo(userId),
      ...tokens.map((t) => ({ nameNormalized: { contains: t } })),
      ...(opts.category ? [{ category: opts.category }] : []),
    ],
  };

  const [total, rows] = await Promise.all([
    prisma.food.count({ where }),
    prisma.food.findMany({
      where,
      // Custom foods first (userId nulls last), then alphabetical.
      orderBy: [{ userId: { sort: "asc", nulls: "last" } }, { name: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { items: rows.map(toFoodDTO), total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Foods this user logged most recently, for one-tap re-logging. */
export async function getRecentFoods(userId: string, limit = 8): Promise<FoodDTO[]> {
  const recent = await prisma.foodEntry.findMany({
    where: { userId, food: { archivedAt: null } },
    orderBy: { createdAt: "desc" },
    take: 60,
    select: { foodId: true },
  });
  const ids = [...new Set(recent.map((r) => r.foodId))].slice(0, limit);
  if (ids.length === 0) return [];
  const foods = await prisma.food.findMany({ where: { id: { in: ids }, ...visibleTo(userId) } });
  const byId = new Map(foods.map((f) => [f.id, f]));
  return ids.flatMap((id) => (byId.has(id) ? [toFoodDTO(byId.get(id)!)] : []));
}

/** A food the user may log: catalogue or their own, not archived. */
export async function getLoggableFood(userId: string, foodId: string): Promise<Food> {
  const food = await prisma.food.findFirst({ where: { id: foodId, ...visibleTo(userId) } });
  if (!food) throw new FoodNotFoundError();
  return food;
}

function customFoodData(v: CustomFoodValues) {
  return {
    name: v.name,
    nameNormalized: normalizeFoodName(v.name),
    category: v.category,
    dietType: v.dietType,
    basis: v.basis,
    servingSize: v.servingSize,
    servingLabel: v.servingLabel ?? null,
    calories: v.calories,
    proteinG: v.proteinG,
    carbsG: v.carbsG,
    fatG: v.fatG,
    fiberG: v.fiberG ?? null,
    source: v.source ?? "Entered by you",
  };
}

export async function createCustomFood(userId: string, v: CustomFoodValues): Promise<FoodDTO> {
  // User-entered values are never marked verified.
  const food = await prisma.food.create({ data: { userId, verified: false, isSeed: false, ...customFoodData(v) } });
  return toFoodDTO(food);
}

/** Edits only the user's own food. Past entries keep their snapshot, so history is unchanged. */
export async function updateCustomFood(userId: string, foodId: string, v: CustomFoodValues): Promise<FoodDTO> {
  const res = await prisma.food.updateMany({ where: { id: foodId, userId, archivedAt: null }, data: customFoodData(v) });
  if (res.count === 0) throw new FoodNotFoundError();
  return toFoodDTO(await prisma.food.findUniqueOrThrow({ where: { id: foodId } }));
}

/** Soft delete: logged entries still reference the food, so it is hidden rather than removed. */
export async function archiveCustomFood(userId: string, foodId: string) {
  const res = await prisma.food.updateMany({ where: { id: foodId, userId, archivedAt: null }, data: { archivedAt: new Date() } });
  if (res.count === 0) throw new FoodNotFoundError();
}
