-- Value constraints Prisma's schema language cannot express. Zod validates the same rules at the API edge.
ALTER TABLE "UserProfile"
  ADD CONSTRAINT "UserProfile_age_check" CHECK ("age" BETWEEN 13 AND 100),
  ADD CONSTRAINT "UserProfile_height_check" CHECK ("heightCm" BETWEEN 100 AND 250),
  ADD CONSTRAINT "UserProfile_startWeight_check" CHECK ("startWeightKg" BETWEEN 25 AND 300),
  ADD CONSTRAINT "UserProfile_targetWeight_check" CHECK ("targetWeightKg" BETWEEN 25 AND 300),
  ADD CONSTRAINT "UserProfile_workouts_check" CHECK ("workoutsPerWeek" BETWEEN 0 AND 14),
  ADD CONSTRAINT "UserProfile_budget_check" CHECK ("monthlyFoodBudget" >= 0),
  ADD CONSTRAINT "UserProfile_meals_check" CHECK ("mealsPerDay" BETWEEN 1 AND 10),
  ADD CONSTRAINT "UserProfile_targets_check" CHECK ("calorieTarget" > 0 AND "proteinTargetG" >= 0 AND "carbsTargetG" >= 0 AND "fatTargetG" >= 0);

ALTER TABLE "Food"
  ADD CONSTRAINT "Food_serving_check" CHECK ("servingSize" > 0),
  ADD CONSTRAINT "Food_macros_check" CHECK ("calories" >= 0 AND "proteinG" >= 0 AND "carbsG" >= 0 AND "fatG" >= 0 AND ("fiberG" IS NULL OR "fiberG" >= 0));

ALTER TABLE "FoodEntry"
  ADD CONSTRAINT "FoodEntry_quantity_check" CHECK ("quantity" > 0 AND "grams" > 0),
  ADD CONSTRAINT "FoodEntry_macros_check" CHECK ("calories" >= 0 AND "proteinG" >= 0 AND "carbsG" >= 0 AND "fatG" >= 0);

ALTER TABLE "WeightEntry"
  ADD CONSTRAINT "WeightEntry_weight_check" CHECK ("weightKg" BETWEEN 25 AND 300);

ALTER TABLE "Workout"
  ADD CONSTRAINT "Workout_duration_check" CHECK ("durationMin" IS NULL OR "durationMin" BETWEEN 1 AND 600);

ALTER TABLE "WorkoutSet"
  ADD CONSTRAINT "WorkoutSet_values_check" CHECK ("reps" > 0 AND "setNumber" > 0 AND "weightKg" >= 0);

ALTER TABLE "WorkoutPlanExercise"
  ADD CONSTRAINT "WorkoutPlanExercise_targets_check" CHECK ("targetSets" > 0 AND "targetReps" > 0);

ALTER TABLE "FoodPurchase"
  ADD CONSTRAINT "FoodPurchase_values_check" CHECK ("quantity" > 0 AND "price" >= 0);

ALTER TABLE "MonthlyBudget"
  ADD CONSTRAINT "MonthlyBudget_amount_check" CHECK ("amount" >= 0);

ALTER TABLE "FoodJournal"
  ADD CONSTRAINT "FoodJournal_scales_check" CHECK ("appetite" BETWEEN 1 AND 5 AND "fullness" BETWEEN 1 AND 5 AND "energy" BETWEEN 1 AND 5),
  ADD CONSTRAINT "FoodJournal_mealTime_check" CHECK ("mealTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
