"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInstallStatus, getServerInstallStatus, promptInstall, subscribeInstall } from "@/lib/pwa-install";
import { cn } from "@/lib/utils";

/** Shown only where installing is possible and the app is not already installed. */
export function InstallAppButton({ className }: { className?: string }) {
  const status = useSyncExternalStore(subscribeInstall, getInstallStatus, getServerInstallStatus);
  const [iosHelpOpen, setIosHelpOpen] = useState(false);

  if (status === "installed" || status === "unavailable") return null;

  async function handleClick() {
    if (status === "ios") {
      setIosHelpOpen(true);
      return;
    }
    const outcome = await promptInstall();
    if (outcome === "accepted") toast.success("GainOS is installed. Open it from your home screen or app list.");
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={handleClick} className={cn("rounded-full", className)}>
        <Download aria-hidden />
        <span className="hidden sm:inline">Install app</span>
        <span className="sr-only sm:hidden">Install app</span>
      </Button>

      <Dialog open={iosHelpOpen} onOpenChange={setIosHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Install GainOS on your iPhone or iPad</DialogTitle>
            <DialogDescription>Safari adds it to your home screen, where it opens full screen like an app.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 text-[15px]">
            <li className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted"><Share className="size-4" aria-hidden /></span>
              Tap the Share button in Safari&apos;s toolbar.
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted"><SquarePlus className="size-4" aria-hidden /></span>
              Choose Add to Home Screen, then tap Add.
            </li>
          </ol>
          <DialogFooter>
            <Button type="button" onClick={() => setIosHelpOpen(false)}>Got it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
