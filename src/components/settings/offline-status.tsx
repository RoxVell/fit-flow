"use client";

import { SettingRow } from "./setting-row";
import { WifiOff } from "lucide-react";
import { useT } from "@/lib/i18n/use-t";
import { useOfflineStatus } from "@/lib/hooks/use-offline-status";

export function OfflineStatusRow() {
  const t = useT();
  const status = useOfflineStatus();

  const label = {
    checking: t.settings.offlineChecking,
    unsupported: t.settings.offlineUnsupported,
    "not-installed": t.settings.offlineNotInstalled,
    partial: t.settings.offlinePartial,
    ready: t.settings.offlineReady,
  }[status.readiness];

  const showDetails =
    status.readiness === "ready" || status.readiness === "partial";

  return (
    <SettingRow icon={WifiOff} label={t.settings.offlineStatus}>
      <div className="max-w-[45vw]">
        <span className={status.readiness === "ready" ? "text-success" : undefined}>{label}</span>
        {showDetails && (
          <span className="block text-xs">
            {t.settings.offlineDetails(
              status.precachedPages,
              status.totalPages,
              status.rscEntries
            )}
          </span>
        )}
        {status.updateWaiting && (
          <span className="block text-xs">{t.settings.offlineUpdateWaiting}</span>
        )}
      </div>
    </SettingRow>
  );
}
