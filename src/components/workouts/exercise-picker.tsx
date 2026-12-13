"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createExerciseAction } from "@/actions/workouts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_ORDER } from "@/lib/config/workouts";
import type { MuscleGroup } from "@/lib/generated/prisma/enums";
import type { ExerciseOption } from "@/lib/services/workouts";

/** Searchable exercise list grouped by muscle, with inline creation of a custom exercise. */
export function ExercisePicker({
  exercises,
  onPick,
  onCreated,
  label = "Add exercise",
}: {
  exercises: ExerciseOption[];
  onPick: (e: ExerciseOption) => void;
  onCreated: (e: ExerciseOption) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [group, setGroup] = useState<MuscleGroup>("CHEST");
  const [pending, startTransition] = useTransition();

  const create = () => {
    startTransition(async () => {
      const res = await createExerciseAction({ name: search, muscleGroup: group });
      if (!res.ok) {
        toast.error(res.fieldErrors?.name?.[0] ?? res.error);
        return;
      }
      toast.success(res.message ?? "Exercise added");
      onCreated(res.data);
      onPick(res.data);
      setOpen(false);
      setCreating(false);
      setSearch("");
    });
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setCreating(false);
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="w-full border-dashed">
          <Plus /> {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-80 rounded-2xl p-0" align="start">
        {creating ? (
          <div className="space-y-3 p-4">
            <p className="text-sm font-semibold">New exercise</p>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Exercise name" aria-label="Exercise name" autoFocus />
            <Select value={group} onValueChange={(v) => setGroup(v as MuscleGroup)}>
              <SelectTrigger className="w-full" aria-label="Muscle group"><SelectValue /></SelectTrigger>
              <SelectContent>
                {MUSCLE_GROUP_ORDER.map((g) => <SelectItem key={g} value={g}>{MUSCLE_GROUP_LABELS[g]}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCreating(false)}>Back</Button>
              <Button type="button" size="sm" onClick={create} disabled={pending || search.trim().length < 2}>
                {pending ? <Loader2 className="animate-spin" /> : null} Create and add
              </Button>
            </div>
          </div>
        ) : (
          <Command>
            <CommandInput placeholder="Search exercises" value={search} onValueChange={setSearch} />
            <CommandList className="max-h-72">
              <CommandEmpty>No exercise matches.</CommandEmpty>
              {MUSCLE_GROUP_ORDER.map((g) => {
                const items = exercises.filter((e) => e.muscleGroup === g);
                if (items.length === 0) return null;
                return (
                  <CommandGroup key={g} heading={MUSCLE_GROUP_LABELS[g]}>
                    {items.map((e) => (
                      <CommandItem
                        key={e.id}
                        value={`${e.name} ${MUSCLE_GROUP_LABELS[g]}`}
                        onSelect={() => {
                          onPick(e);
                          setOpen(false);
                          setSearch("");
                        }}
                      >
                        {e.name}
                        {e.isCustom ? <span className="ml-auto text-xs text-muted-foreground">Yours</span> : null}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                );
              })}
            </CommandList>
            <div className="border-t p-2">
              <Button type="button" variant="ghost" size="sm" className="w-full justify-start" onClick={() => setCreating(true)}>
                <Plus /> {search ? `Create "${search}"` : "Create a custom exercise"}
              </Button>
            </div>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
}
