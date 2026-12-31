"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUpdateAvailable } from "@/lib/hooks/use-update-available";
import { useT } from "@/lib/i18n/use-t";

export function UpdateToast() {
  const t = useT();
  const { updateAvailable, applying, applyUpdate } = useUpdateAvailable();
  if (!updateAvailable && !applying) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-lg"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
        <RefreshCw className={`h-5 w-5 ${applying ? "animate-spin" : ""}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{t.pwa.updateAvailable}</p>
        <p className="text-xs text-muted-foreground">
          {applying ? t.pwa.updating : t.pwa.updateReady}
        </p>
      </div>
      <Button
        size="sm"
        onClick={() => void applyUpdate()}
        className="h-8 shrink-0 text-xs"
        disabled={applying}
      >
        {applying ? t.pwa.updating : t.pwa.reload}
      </Button>
    </div>
  );
}
