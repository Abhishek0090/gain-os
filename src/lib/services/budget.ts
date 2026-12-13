import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { FoodCategory, QuantityUnit, ServingBasis } from "@/lib/generated/prisma/enums";
import { addDays, endOfMonth } from "@/lib/dates";
import { getLoggableFood } from "./foods";
import { valueByFood } from "./budget-calc";

export class PurchaseNotFoundError extends Error {
  constructor() {
    super("Purchase not found");
    this.name = "PurchaseNotFoundError";
  }
}

export type PurchaseWrite = {
  productName: string;
  category: FoodCategory;
  quantity: number;
  unit: QuantityUnit;
  price: number;
  purchasedOn: Date;
  foodId?: string | null;
  notes?: string;
};

export type PurchaseRow = {
  id: string;
  productName: string;
  category: FoodCategory;
  quantity: number;
  unit: QuantityUnit;
  price: number;
  purchasedOn: Date;
  notes: string | null;
  food: { id: string; name: string; basis: ServingBasis; servingSize: number; servingLabel: string | null; calories: number; proteinG: number; carbsG: number; fatG: number } | null;
};

const purchaseSelect = {
  id: true,
  productName: true,
  category: true,
  quantity: true,
  unit: true,
  price: true,
  purchasedOn: true,
  notes: true,
  food: { select: { id: true, name: true, basis: true, servingSize: true, servingLabel: true, calories: true, proteinG: true, carbsG: true, fatG: true } },
} as const;

function toRow(p: { price: { toString(): string } } & Omit<PurchaseRow, "price">): PurchaseRow {
  return { ...p, price: Number(p.price) };
}

/** A linked food must be one the user can see; the link is optional. */
async function resolveFoodId(userId: string, foodId?: string | null) {
  if (!foodId) return null;
  return (await getLoggableFood(userId, foodId)).id;
}

export async function createPurchase(userId: string, v: PurchaseWrite) {
  const foodId = await resolveFoodId(userId, v.foodId);
  return prisma.foodPurchase.create({
    data: { userId, foodId, productName: v.productName, category: v.category, quantity: v.quantity, unit: v.unit, price: v.price, purchasedOn: v.purchasedOn, notes: v.notes ?? null },
    select: { id: true },
  });
}

export async function updatePurchase(userId: string, id: string, v: PurchaseWrite) {
  const existing = await prisma.foodPurchase.findFirst({ where: { id, userId }, select: { foodId: true } });
  if (!existing) throw new PurchaseNotFoundError();
  // Keep an existing link even if that food was archived since; only new links are checked.
  const foodId = v.foodId && v.foodId === existing.foodId ? existing.foodId : await resolveFoodId(userId, v.foodId);
  await prisma.foodPurchase.update({
    where: { id },
    data: { foodId, productName: v.productName, category: v.category, quantity: v.quantity, unit: v.unit, price: v.price, purchasedOn: v.purchasedOn, notes: v.notes ?? null },
  });
}

export async function deletePurchase(userId: string, id: string) {
  const res = await prisma.foodPurchase.deleteMany({ where: { id, userId } });
  if (res.count === 0) throw new PurchaseNotFoundError();
}

/** Every purchase in a month (for totals and charts). Capped as a safety net. */
export async function getMonthPurchases(userId: string, month: Date): Promise<PurchaseRow[]> {
  const rows = await prisma.foodPurchase.findMany({
    where: { userId, purchasedOn: { gte: month, lte: endOfMonth(month) } },
    orderBy: [{ purchasedOn: "desc" }, { createdAt: "desc" }],
    take: 2000,
    select: purchaseSelect,
  });
  return rows.map(toRow);
}

export async function listPurchases(userId: string, month: Date, page = 1, pageSize = 15) {
  const p = Math.max(page, 1);
  const where = { userId, purchasedOn: { gte: month, lte: endOfMonth(month) } };
  const [total, rows] = await Promise.all([
    prisma.foodPurchase.count({ where }),
    prisma.foodPurchase.findMany({ where, orderBy: [{ purchasedOn: "desc" }, { createdAt: "desc" }], skip: (p - 1) * pageSize, take: pageSize, select: purchaseSelect }),
  ]);
  return { items: rows.map(toRow), total, page: p, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getMonthBudget(userId: string, month: Date, fallback: number) {
  const row = await prisma.monthlyBudget.findUnique({ where: { userId_month: { userId, month } }, select: { amount: true } });
  return { amount: row ? Number(row.amount) : fallback, isSet: !!row };
}

export async function setMonthBudget(userId: string, month: Date, amount: number) {
  await prisma.monthlyBudget.upsert({
    where: { userId_month: { userId, month } },
    create: { userId, month, amount },
    update: { amount },
  });
}

/** Protein value of linked purchases over the last 90 days, best value first. */
export async function getProteinValue(userId: string, today: Date) {
  const rows = await prisma.foodPurchase.findMany({
    where: { userId, foodId: { not: null }, purchasedOn: { gte: addDays(today, -90), lte: today } },
    select: { quantity: true, unit: true, price: true, food: { select: { id: true, name: true, basis: true, servingSize: true, calories: true, proteinG: true, carbsG: true, fatG: true } } },
  });
  return valueByFood(
    rows.flatMap((r) => (r.food ? [{ foodId: r.food.id, name: r.food.name, food: r.food, quantity: r.quantity, unit: r.unit, price: Number(r.price) }] : [])),
  );
}
