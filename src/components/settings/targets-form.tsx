"use client";

import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateTargetsAction } from "@/actions/profile";
import { targetSettingsSchema, type TargetSettingsInput, type TargetSettingsValues } from "@/lib/validations/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { applyServerErrors } from "@/hooks/apply-server-errors";

type NumericKey = Exclude<keyof TargetSettingsInput, "targetsOverridden">;

export function TargetsForm({ defaults }: { defaults: TargetSettingsInput }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<TargetSettingsInput, unknown, TargetSettingsValues>({
    resolver: zodResolver(targetSettingsSchema),
    defaultValues: defaults,
  });
  const manual = useWatch({ control: form.control, name: "targetsOverridden" });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await updateTargetsAction(values);
      if (!res.ok) {
        toast.error(res.error);
        applyServerErrors(form.setError, res.fieldErrors);
        return;
      }
      toast.success(res.message ?? "Saved");
      form.reset({ ...values, ...res.data });
    });
  });

  const num = (name: NumericKey, label: string, opts: { step?: string; suffix?: string; disabled?: boolean; description?: string } = {}) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`t-${name}`}>
        {label}
        {opts.suffix ? <span className="font-normal text-muted-foreground"> ({opts.suffix})</span> : null}
      </FieldLabel>
      <Input
        id={`t-${name}`}
        type="number"
        inputMode="decimal"
        step={opts.step ?? "1"}
        readOnly={opts.disabled}
        aria-readonly={opts.disabled}
        className={opts.disabled ? "bg-muted/60 text-muted-foreground" : undefined}
        aria-invalid={!!errors[name]}
        {...form.register(name, { valueAsNumber: true })}
      />
      {opts.description ? <FieldDescription>{opts.description}</FieldDescription> : null}
      <FieldError errors={[errors[name]]} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          {num("calorieSurplus", "Calorie surplus", { suffix: "kcal/day", step: "50", disabled: manual, description: "Added to estimated maintenance. 300-500 is a common lean-bulk range." })}
          {num("proteinPerKg", "Protein per kg", { suffix: "g/kg", step: "0.1", disabled: manual, description: "Multiplied by your current weight." })}
        </div>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor="t-override">Set targets manually</FieldLabel>
            <FieldDescription>Use your own numbers, for example from a dietitian, instead of the formula.</FieldDescription>
          </FieldContent>
          <Controller
            control={form.control}
            name="targetsOverridden"
            render={({ field }) => <Switch id="t-override" checked={field.value} onCheckedChange={field.onChange} />}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-4">
          {num("calorieTarget", "Calories", { suffix: "kcal", step: "10", disabled: !manual })}
          {num("proteinTargetG", "Protein", { suffix: "g", disabled: !manual })}
          {num("carbsTargetG", "Carbs", { suffix: "g", disabled: !manual })}
          {num("fatTargetG", "Fat", { suffix: "g", disabled: !manual })}
        </div>
      </FieldGroup>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || !isDirty}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save targets
        </Button>
      </div>
    </form>
  );
}
