import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopBar } from "@/components/layout/top-bar";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-svh">
      <AppSidebar />
      <div className="flex min-h-svh min-w-0 flex-col lg:pl-72">
        <TopBar />
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-[90rem] animate-in fade-in-0 slide-in-from-bottom-1 duration-300">{children}</div>
        </main>
      </div>
    </div>
  );
}
