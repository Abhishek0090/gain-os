import type { LucideIcon } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { PageHeader } from "./page-header";
import { EmptyState } from "./empty-state";

/** Temporary page body for modules scheduled in later build phases. Still auth-protected. */
export async function ModulePlaceholder({ title, description, icon, phase }: { title: string; description: string; icon: LucideIcon; phase: number }) {
  await requireOnboardedUser();
  return (
    <div className="space-y-8">
      <PageHeader title={title} description={description} />
      <EmptyState icon={icon} title="Not built yet" description={`This module is scheduled for build phase ${phase}.`} />
    </div>
  );
}
