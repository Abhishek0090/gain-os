import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";

export const metadata: Metadata = { title: "Set up your plan" };

export default function OnboardingPage() {
  return (
    <div className="min-h-svh bg-background">
      <header className="flex h-16 items-center border-b bg-card px-4 sm:px-8">
        <Logo href="/onboarding" />
        <ThemeToggle className="ml-auto" />
      </header>
      <main className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
        <div className="mb-8 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Let&apos;s set up your plan</h1>
          <p className="text-sm text-muted-foreground">
            Your answers set your daily calorie and protein targets. You can change any of them later in Settings.
          </p>
        </div>
        <Card>
          <CardContent className="p-6 sm:p-8">
            <Suspense fallback={<FormSkeleton />}>
              <OnboardingFormForUser />
            </Suspense>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

async function OnboardingFormForUser() {
  const user = await requireUser();
  if (user.onboardedAt) redirect("/dashboard");
  return <OnboardingForm defaultName={user.name ?? ""} />;
}

function FormSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-2 w-full" />
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-10 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    </div>
  );
}
