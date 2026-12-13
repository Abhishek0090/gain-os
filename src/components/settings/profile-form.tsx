"use client";

import { useTransition } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateProfileAction } from "@/actions/profile";
import { profileSettingsSchema, type ProfileSettingsInput, type ProfileSettingsValues } from "@/lib/validations/profile";
import { ACTIVITY_OPTIONS, CURRENCY_OPTIONS, DIET_OPTIONS, GENDER_OPTIONS } from "@/lib/config/options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { applyServerErrors } from "@/hooks/apply-server-errors";

const NO_GENDER = "UNSPECIFIED";

export function ProfileForm({ defaults }: { defaults: ProfileSettingsInput }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileSettingsInput, unknown, ProfileSettingsValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: defaults,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await updateProfileAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      form.reset(values);
    });
  });

  const err = (name: FieldPath<ProfileSettingsInput>) => errors[name as keyof typeof errors] as { message?: string } | undefined;

  const num = (name: FieldPath<ProfileSettingsInput>, label: string, step = "1", suffix?: string) => (
    <Field data-invalid={!!err(name)}>
      <FieldLabel htmlFor={`p-${name}`}>{label}{suffix ? <span className="font-normal text-muted-foreground"> ({suffix})</span> : null}</FieldLabel>
      <Input id={`p-${name}`} type="number" inputMode="decimal" step={step} aria-invalid={!!err(name)} {...form.register(name, { valueAsNumber: true })} />
      <FieldError errors={[err(name)]} />
    </Field>
  );

  const select = <T extends string>(name: FieldPath<ProfileSettingsInput>, label: string, options: readonly { value: T; label: string }[]) => (
    <Field data-invalid={!!err(name)}>
      <FieldLabel htmlFor={`p-${name}`}>{label}</FieldLabel>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Select value={(field.value as string | null | undefined) ?? ""} onValueChange={field.onChange}>
            <SelectTrigger id={`p-${name}`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      />
      <FieldError errors={[err(name)]} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="p-name">Name</FieldLabel>
            <Input id="p-name" autoComplete="name" {...form.register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="p-gender">Gender <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
            <Controller
              control={form.control}
              name="gender"
              render={({ field }) => (
                <Select value={field.value ?? NO_GENDER} onValueChange={(v) => field.onChange(v === NO_GENDER ? null : v)}>
                  <SelectTrigger id="p-gender" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_GENDER}>Prefer not to say</SelectItem>
                    {GENDER_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {num("age", "Age", "1", "years")}
          {num("heightCm", "Height", "0.1", "cm")}
          {num("targetWeightKg", "Target weight", "0.1", "kg")}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {select("activityLevel", "Activity level", ACTIVITY_OPTIONS)}
          {select("dietaryPreference", "Dietary preference", DIET_OPTIONS)}
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {num("workoutsPerWeek", "Workouts per week")}
          {num("mealsPerDay", "Meals per day")}
          {num("monthlyFoodBudget", "Monthly food budget", "100")}
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {select("currency", "Currency", CURRENCY_OPTIONS.map((c) => ({ value: c, label: c })))}
          <Field data-invalid={!!errors.country}>
            <FieldLabel htmlFor="p-country">Country</FieldLabel>
            <Input id="p-country" {...form.register("country")} />
            <FieldError errors={[errors.country]} />
          </Field>
          <Field data-invalid={!!errors.timezone}>
            <FieldLabel htmlFor="p-timezone">Timezone</FieldLabel>
            <Input id="p-timezone" {...form.register("timezone")} />
            <FieldDescription>Decides when your day starts, e.g. Asia/Kolkata.</FieldDescription>
            <FieldError errors={[errors.timezone]} />
          </Field>
        </div>
      </FieldGroup>
      <p className="text-xs text-muted-foreground">
        Current weight is taken from your latest entry on the Weight Progress page. Saving recalculates your daily targets unless you have set them manually.
      </p>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || !isDirty}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save profile
        </Button>
      </div>
    </form>
  );
}
