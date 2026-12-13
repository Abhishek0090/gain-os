import type { Metadata } from "next";
import { Bot } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = { title: "AI Coach" };

export default function Page() {
  return <ModulePlaceholder title="AI Coach" description="Personalised suggestions based on what you have actually logged." icon={Bot} phase={5} />;
}
