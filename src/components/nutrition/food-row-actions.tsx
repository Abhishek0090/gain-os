"use client";

import { useTransition } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { archiveCustomFoodAction } from "@/actions/foods";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CustomFoodDialog } from "./custom-food-dialog";
import type { FoodDTO } from "@/types/food";

export function FoodRowActions({ food }: { food: FoodDTO }) {
  const [pending, startTransition] = useTransition();

  const archive = () =>
    startTransition(async () => {
      const res = await archiveCustomFoodAction(food.id);
      if (res.ok) toast.success(res.message ?? "Removed");
      else toast.error(res.error);
    });

  return (
    <div className="flex items-center gap-1">
      <CustomFoodDialog
        food={food}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${food.name}`}>
            <Pencil />
          </Button>
        }
      />
      <AlertDialog>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${food.name}`} disabled={pending}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <AlertDialogTrigger asChild>
              <DropdownMenuItem variant="destructive">
                <Trash2 /> Remove food
              </DropdownMenuItem>
            </AlertDialogTrigger>
          </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {food.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from search. Diary entries you already logged with it stay as they are.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={archive}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
