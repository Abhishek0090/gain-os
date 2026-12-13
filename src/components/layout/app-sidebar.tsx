import { Logo } from "./logo";
import { SidebarNav } from "./sidebar-nav";

/** Static shell: no session reads, so it prerenders and shows instantly on navigation. */
export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-20 items-center px-6">
        <Logo href="/dashboard" tone="dark" />
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <p className="px-4 pb-3 text-xs font-semibold tracking-wider text-sidebar-muted/80 uppercase">Menu</p>
        <SidebarNav />
      </div>
      <div className="m-4 rounded-2xl bg-sidebar-accent/60 p-4">
        <p className="text-xs leading-relaxed text-sidebar-muted">
          GainOS gives general fitness and nutrition guidance, not medical advice.
        </p>
      </div>
    </aside>
  );
}
