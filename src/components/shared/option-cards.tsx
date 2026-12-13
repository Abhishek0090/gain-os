"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

export type Option<T extends string> = { value: T; label: string; description?: string };

/** Accessible radio group rendered as selectable cards. */
export function OptionCards<T extends string>({
  name,
  value,
  onChange,
  options,
  columns = 3,
  invalid,
}: {
  name: string;
  value: T | null | undefined;
  onChange: (value: T) => void;
  options: Option<T>[];
  columns?: 1 | 2 | 3;
  invalid?: boolean;
}) {
  return (
    <RadioGroup
      name={name}
      value={value ?? ""}
      onValueChange={(v) => onChange(v as T)}
      aria-invalid={invalid}
      className={cn("grid gap-2", columns === 3 && "sm:grid-cols-3", columns === 2 && "sm:grid-cols-2")}
    >
      {options.map((o) => {
        const id = `${name}-${o.value}`;
        const selected = value === o.value;
        return (
          <label
            key={o.value}
            htmlFor={id}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 text-sm transition-all duration-150 hover:border-primary/40",
              "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
              selected && "border-primary bg-accent/60 shadow-sm",
            )}
          >
            <RadioGroupItem id={id} value={o.value} className="mt-0.5" />
            <span className="space-y-0.5">
              <span className="block font-medium">{o.label}</span>
              {o.description ? <span className="block text-xs text-muted-foreground">{o.description}</span> : null}
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
