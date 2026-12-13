import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { searchFoods } from "@/lib/services/foods";
import { foodSearchSchema, type FoodSearchParams } from "@/lib/validations/food";
import { PageHeader } from "@/components/shared/page-header";
import { Pager } from "@/components/shared/pager";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FoodFilters } from "@/components/nutrition/food-filters";
import { FoodList } from "@/components/nutrition/food-list";
import { CustomFoodDialog } from "@/components/nutrition/custom-food-dialog";

export const metadata: Metadata = { title: "Nutrition" };

function hrefFor(params: FoodSearchParams, page: number) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.category) sp.set("category", params.category);
  if (params.scope === "mine") sp.set("scope", "mine");
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `/nutrition?${qs}` : "/nutrition";
}

export default function NutritionPage({ searchParams }: PageProps<"/nutrition">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Nutrition"
        description="Search the food database or add your own foods. Values are per 100 g/ml or per piece, plus your usual portion."
        actions={
          <CustomFoodDialog
            trigger={
              <Button>
                <Plus /> Add custom food
              </Button>
            }
          />
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <FoodResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FoodResults({ searchParams }: { searchParams: PageProps<"/nutrition">["searchParams"] }) {
  const { user } = await requireOnboardedUser();
  const params = foodSearchSchema.parse(await searchParams);
  const result = await searchFoods(user.id, { ...params, pageSize: 20 });

  const emptyHint = params.scope === "mine" && !params.q
    ? "You haven't added any foods yet. Use \"Add custom food\" for packaged foods or home recipes."
    : "Try a shorter search, another spelling or a different category. You can also add it as a custom food.";

  return (
    <div className="space-y-5">
      <FoodFilters q={params.q} category={params.category} scope={params.scope} />
      <FoodList foods={result.items} emptyHint={emptyHint} />
      <Pager page={result.page} pageCount={result.pageCount} total={result.total} noun="foods" hrefFor={(p) => hrefFor(params, p)} />
      <p className="text-[13px] text-muted-foreground">
        Reference values come from USDA FoodData Central, IFCT 2017 (National Institute of Nutrition, India) and typical pack labels. Brands and home recipes vary, so check labels where you can.
      </p>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading foods">
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-[32rem] w-full rounded-3xl" />
    </div>
  );
}
