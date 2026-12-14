import { CheckCircle2 } from "lucide-react";
import { InstallAppButton } from "@/components/layout/install-app-button";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const POINTS = [
  "Daily calorie and protein targets from your own profile",
  "Meal logging with an Indian food database",
  "Weight trend, workouts and food spending in one place",
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1.1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div aria-hidden className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-sidebar-primary/15 blur-3xl" />
        <Logo tone="dark" />
        <div className="relative max-w-md space-y-6">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight">
            Gain weight with a plan you can measure.
          </h2>
          <ul className="space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-sm text-sidebar-muted">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sidebar-primary" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-sidebar-muted">General guidance only. Not a substitute for advice from a doctor or dietitian.</p>
      </section>
      <main className="relative flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="absolute top-4 right-4 flex items-center gap-1.5">
          <InstallAppButton />
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          {children}
        </div>
      </main>
    </div>
  );
}
