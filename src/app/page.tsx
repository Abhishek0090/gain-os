import Link from "next/link";
import { ArrowRight, Dumbbell, Salad, Scale, Wallet } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const FEATURES = [
  { icon: Salad, title: "Calories and protein", body: "Targets from your body and activity, and meal logging with common Indian foods." },
  { icon: Scale, title: "Weight trend", body: "Daily entries, weekly averages and an estimate of when you'll reach your target." },
  { icon: Dumbbell, title: "Workouts", body: "Plans, sets, reps and personal records, so the weight you gain is useful." },
  { icon: Wallet, title: "Food budget", body: "Track spending and find the cheapest protein for your money." },
];

export default function Home() {
  return (
    <div className="min-h-svh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost"><Link href="/login">Sign in</Link></Button>
          <Button asChild><Link href="/register">Get started</Link></Button>
        </nav>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24">
          <div className="max-w-2xl space-y-6">
            <p className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              For people who find it hard to gain weight
            </p>
            <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
              Gain weight with a plan you can <span className="text-primary">measure</span>.
            </h1>
            <p className="text-lg text-muted-foreground">
              GainOS turns your height, weight and routine into daily targets, then tracks meals, weight, workouts and food spending against them.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/register">Create your plan <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/login">I have an account</Link></Button>
            </div>
          </div>
        </section>
        <section className="border-t bg-card">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="space-y-3">
                <span className="grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" aria-hidden /></span>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-xs text-muted-foreground sm:px-6">
        GainOS provides general fitness and nutrition information and is not a substitute for professional medical advice.
      </footer>
    </div>
  );
}
