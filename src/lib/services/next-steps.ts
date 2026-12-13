/**
 * Deterministic suggestions derived only from the user's own records and targets.
 * Pure, so it is unit-tested; the AI Coach will replace the wording, not the facts it relies on.
 */

export type NextStep = { id: string; text: string; href: string; tone: "action" | "info" | "good" };

export type NextStepInput = {
  weighedToday: boolean;
  calories: { eaten: number; target: number };
  protein: { eaten: number; target: number };
  workouts: { done: number; goal: number; daysLeftInWeek: number };
  spend: { spent: number; budget: number; elapsedDays: number; totalDays: number };
};

export function buildNextSteps(i: NextStepInput, limit = 4): NextStep[] {
  const steps: NextStep[] = [];

  if (!i.weighedToday) {
    steps.push({ id: "weigh", text: "Log today's weight to keep your trend accurate.", href: "/weight", tone: "action" });
  }

  const kcalGap = Math.round(i.calories.target - i.calories.eaten);
  const proteinGap = Math.round(i.protein.target - i.protein.eaten);
  if (i.calories.eaten === 0) {
    steps.push({ id: "food", text: `No food logged yet today. Your target is ${i.calories.target.toLocaleString("en-IN")} kcal and ${i.protein.target} g protein.`, href: "/diary", tone: "action" });
  } else if (kcalGap > 0 || proteinGap > 0) {
    const parts = [kcalGap > 0 ? `${kcalGap.toLocaleString("en-IN")} kcal` : null, proteinGap > 0 ? `${proteinGap} g protein` : null].filter(Boolean);
    steps.push({ id: "gap", text: `${parts.join(" and ")} left to reach today's target.`, href: "/diary", tone: "action" });
  } else {
    steps.push({ id: "hit", text: "You've reached today's calorie and protein targets.", href: "/diary", tone: "good" });
  }

  const remainingWorkouts = i.workouts.goal - i.workouts.done;
  if (remainingWorkouts <= 0) {
    steps.push({ id: "workouts", text: `Weekly workout goal reached (${i.workouts.done}/${i.workouts.goal}).`, href: "/workouts", tone: "good" });
  } else if (remainingWorkouts > i.workouts.daysLeftInWeek) {
    steps.push({ id: "workouts", text: `${remainingWorkouts} workouts left this week, but only ${i.workouts.daysLeftInWeek} days remain.`, href: "/workouts", tone: "info" });
  } else {
    steps.push({ id: "workouts", text: `${remainingWorkouts} workout${remainingWorkouts === 1 ? "" : "s"} left to hit this week's goal.`, href: "/workouts", tone: "action" });
  }

  if (i.spend.budget > 0 && i.spend.spent > 0) {
    const expected = (i.spend.budget * i.spend.elapsedDays) / i.spend.totalDays;
    if (i.spend.spent > expected * 1.1) {
      steps.push({ id: "spend", text: "Food spending is ahead of your monthly budget pace.", href: "/budget", tone: "info" });
    }
  }

  return steps.slice(0, limit);
}
