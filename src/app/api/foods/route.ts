import { assertUserId, UnauthorizedError } from "@/lib/auth/dal";
import { getRecentFoods, searchFoods } from "@/lib/services/foods";
import { foodSearchSchema } from "@/lib/validations/food";

/**
 * Food search for the add-food dialog. Authenticated, user-scoped (catalogue + own foods), paginated.
 * An empty query with page 1 also returns the user's recently logged foods.
 */
export async function GET(request: Request) {
  let userId: string;
  try {
    userId = await assertUserId();
  } catch (err) {
    if (err instanceof UnauthorizedError) return Response.json({ error: "Unauthorized" }, { status: 401 });
    throw err;
  }

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const { q, category, scope, page } = foodSearchSchema.parse(params);

  try {
    const [results, recent] = await Promise.all([
      searchFoods(userId, { q, category, scope, page, pageSize: 12 }),
      !q && page === 1 ? getRecentFoods(userId, 6) : Promise.resolve([]),
    ]);
    return Response.json({ ...results, recent }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("[api:foods]", err);
    return Response.json({ error: "Search failed" }, { status: 500 });
  }
}
