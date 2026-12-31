"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { useSyncState } from "@/lib/sync/sync-service";
import { useT } from "@/lib/i18n/use-t";

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function OfflineBanner() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const { pending } = useSyncState();
  const t = useT();
  if (online) return null;

  return (
    <div
      role="status"
      className="pointer-events-none flex items-center gap-2 rounded-xl bg-brand-soft px-3 py-2 text-xs font-medium text-foreground shadow-sm"
    >
      <WifiOff className="size-4 shrink-0 text-brand" aria-hidden />
      <span>
        {t.pwa.offlineTitle}{" "}
        {pending > 0 ? t.pwa.pendingChanges(pending) : t.pwa.offlineNoPending}
      </span>
    </div>
  );
}
