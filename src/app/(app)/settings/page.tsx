import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { getCurrentWeightKg } from "@/lib/services/profile";
import { calculateBmi } from "@/lib/services/targets";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/components/settings/profile-form";
import { TargetsForm } from "@/components/settings/targets-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, profile } = await requireOnboardedUser();
  const currentKg = await getCurrentWeightKg(user.id, profile.startWeightKg);

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Your profile, daily targets and account." />

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Current weight {currentKg.toFixed(1)} kg · BMI {calculateBmi(currentKg, profile.heightCm)}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            defaults={{
              name: user.name ?? "",
              age: profile.age,
              gender: profile.gender,
              heightCm: profile.heightCm,
              targetWeightKg: profile.targetWeightKg,
              activityLevel: profile.activityLevel,
              workoutsPerWeek: profile.workoutsPerWeek,
              dietaryPreference: profile.dietaryPreference,
              monthlyFoodBudget: profile.monthlyFoodBudget,
              mealsPerDay: profile.mealsPerDay,
              country: profile.country,
              currency: profile.currency,
              timezone: profile.timezone,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daily targets</CardTitle>
          <CardDescription>
            Estimates from the Mifflin-St Jeor equation, your activity level and a calorie surplus. They are a starting point, not medical advice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TargetsForm
            defaults={{
              calorieSurplus: profile.calorieSurplus,
              proteinPerKg: profile.proteinPerKg,
              targetsOverridden: profile.targetsOverridden,
              calorieTarget: profile.calorieTarget,
              proteinTargetG: profile.proteinTargetG,
              carbsTargetG: profile.carbsTargetG,
              fatTargetG: profile.fatTargetG,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          <dl className="grid gap-2 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">Email</dt>
            <dd>{user.email}</dd>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
