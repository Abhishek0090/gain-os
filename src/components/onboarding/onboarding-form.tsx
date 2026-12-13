"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { completeOnboardingAction } from "@/actions/profile";
import { onboardingSchema, type OnboardingInput, type OnboardingValues } from "@/lib/validations/profile";
import { calculateDailyTargets } from "@/lib/services/targets";
import { ACTIVITY_OPTIONS, CURRENCY_OPTIONS, DIET_OPTIONS, GENDER_OPTIONS } from "@/lib/config/options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { OptionCards } from "@/components/shared/option-cards";
import { applyServerErrors } from "@/hooks/apply-server-errors";
import { cn } from "@/lib/utils";
import { TargetPreview } from "./target-preview";

const STEPS: { title: string; description: string; fields: FieldPath<OnboardingInput>[] }[] = [
  { title: "About you", description: "Used to estimate your energy needs.", fields: ["name", "age", "gender", "heightCm"] },
  {
    title: "Goal and activity",
    description: "Where you are, where you want to be, and how active you are.",
    fields: ["currentWeightKg", "targetWeightKg", "activityLevel", "workoutsPerWeek"],
  },
  {
    title: "Food and budget",
    description: "So suggestions fit what you eat and what you spend.",
    fields: ["dietaryPreference", "mealsPerDay", "monthlyFoodBudget", "currency", "country"],
  },
];

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<OnboardingInput, unknown, OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    mode: "onTouched",
    defaultValues: {
      name: defaultName,
      gender: null,
      country: "India",
      currency: "INR",
      mealsPerDay: 4,
      workoutsPerWeek: 3,
    },
  });
  const { errors } = form.formState;
  const watched = useWatch({ control: form.control });

  const targets = useMemo(() => {
    const { age, heightCm, currentWeightKg, activityLevel, gender } = watched;
    if (!age || !heightCm || !currentWeightKg || !activityLevel) return null;
    if ([age, heightCm, currentWeightKg].some((n) => !Number.isFinite(Number(n)) || Number(n) <= 0)) return null;
    return calculateDailyTargets({
      age: Number(age),
      heightCm: Number(heightCm),
      weightKg: Number(currentWeightKg),
      activityLevel,
      gender: gender ?? null,
    });
  }, [watched]);

  async function next() {
    const valid = await form.trigger(STEPS[step].fields, { shouldFocus: true });
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    startTransition(async () => {
      const res = await completeOnboardingAction(values, timezone);
      if (!res.ok) {
        setFormError(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success("Your plan is ready");
      router.replace("/dashboard");
      router.refresh();
    });
  });

  const numberField = (name: FieldPath<OnboardingInput>, label: string, opts: { suffix?: string; step?: string; description?: string } = {}) => (
    <Field data-invalid={!!errors[name as keyof typeof errors]}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <div className="relative">
        <Input
          id={name}
          type="number"
          inputMode="decimal"
          step={opts.step ?? "1"}
          aria-invalid={!!errors[name as keyof typeof errors]}
          className={cn(opts.suffix && "pr-12")}
          {...form.register(name, { valueAsNumber: true })}
        />
        {opts.suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{opts.suffix}</span>
        ) : null}
      </div>
      {opts.description ? <FieldDescription>{opts.description}</FieldDescription> : null}
      <FieldError errors={[errors[name as keyof typeof errors] as { message?: string } | undefined]} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8">
      <ol className="grid grid-cols-3 gap-2" aria-label="Onboarding progress">
        {STEPS.map((s, i) => (
          <li key={s.title} className="space-y-2" aria-current={i === step ? "step" : undefined}>
            <div className={cn("h-1.5 rounded-full transition-colors duration-300", i <= step ? "bg-primary" : "bg-muted")} />
            <p className={cn("text-xs font-medium", i === step ? "text-foreground" : "text-muted-foreground")}>
              <span className="sr-only">Step {i + 1}: </span>
              {s.title}
            </p>
          </li>
        ))}
      </ol>

      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{STEPS[step].title}</h2>
        <p className="text-sm text-muted-foreground">{STEPS[step].description}</p>
      </div>

      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <div className={cn(step !== 0 && "hidden")}>
        <FieldGroup>
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            {numberField("age", "Age", { suffix: "years" })}
            {numberField("heightCm", "Height", { suffix: "cm", step: "0.1" })}
          </div>
          <FieldSet>
            <FieldLegend variant="label">Gender <span className="font-normal text-muted-foreground">(optional)</span></FieldLegend>
            <Controller
              control={form.control}
              name="gender"
              render={({ field }) => (
                <OptionCards name="gender" value={field.value ?? null} onChange={field.onChange} options={GENDER_OPTIONS} />
              )}
            />
            <FieldDescription>Only used for the metabolic rate formula. Leave blank to use a neutral estimate.</FieldDescription>
          </FieldSet>
        </FieldGroup>
      </div>

      <div className={cn(step !== 1 && "hidden")}>
        <FieldGroup>
          <div className="grid gap-5 sm:grid-cols-2">
            {numberField("currentWeightKg", "Current weight", { suffix: "kg", step: "0.1", description: "Saved as today's weight entry." })}
            {numberField("targetWeightKg", "Target weight", { suffix: "kg", step: "0.1" })}
          </div>
          <Field data-invalid={!!errors.activityLevel}>
            <FieldLabel htmlFor="activityLevel">Activity level</FieldLabel>
            <Controller
              control={form.control}
              name="activityLevel"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger id="activityLevel" className="w-full" aria-invalid={!!errors.activityLevel}>
                    <SelectValue placeholder="Choose your typical activity" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.activityLevel]} />
          </Field>
          {numberField("workoutsPerWeek", "Workouts per week", { suffix: "/ week" })}
          <TargetPreview targets={targets} />
        </FieldGroup>
      </div>

      <div className={cn(step !== 2 && "hidden")}>
        <FieldGroup>
          <FieldSet data-invalid={!!errors.dietaryPreference}>
            <FieldLegend variant="label">Dietary preference</FieldLegend>
            <Controller
              control={form.control}
              name="dietaryPreference"
              render={({ field }) => (
                <OptionCards name="dietaryPreference" value={field.value} onChange={field.onChange} options={DIET_OPTIONS} invalid={!!errors.dietaryPreference} />
              )}
            />
            <FieldError errors={[errors.dietaryPreference]} />
          </FieldSet>
          <div className="grid gap-5 sm:grid-cols-2">
            {numberField("mealsPerDay", "Meals per day")}
            {numberField("monthlyFoodBudget", "Monthly food budget", { step: "100" })}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.currency}>
              <FieldLabel htmlFor="currency">Currency</FieldLabel>
              <Controller
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value ?? "INR"} onValueChange={field.onChange}>
                    <SelectTrigger id="currency" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CURRENCY_OPTIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.currency]} />
            </Field>
            <Field data-invalid={!!errors.country}>
              <FieldLabel htmlFor="country">Country</FieldLabel>
              <Input id="country" autoComplete="country-name" {...form.register("country")} />
              <FieldError errors={[errors.country]} />
            </Field>
          </div>
          <TargetPreview targets={targets} />
        </FieldGroup>
      </div>

      <div className="flex items-center justify-between gap-3 border-t pt-6">
        <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || pending}>
          <ArrowLeft /> Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button type="button" onClick={next}>
            Continue <ArrowRight />
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Check />}
            Create my plan
          </Button>
        )}
      </div>
    </form>
  );
}
