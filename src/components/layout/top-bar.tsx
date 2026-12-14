import { Suspense } from "react";
import { InstallAppButton } from "./install-app-button";
import { MobileNav } from "./mobile-nav";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu, UserMenuSkeleton } from "./user-menu";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <MobileNav />
      <Logo href="/dashboard" className="lg:hidden" />
      <div className="ml-auto flex items-center gap-1.5">
        <InstallAppButton />
        <ThemeToggle />
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
