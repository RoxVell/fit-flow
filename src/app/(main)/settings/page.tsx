"use client";

import { CalendarClock, Languages, Palette, Info, RefreshCw } from "lucide-react";
import { ThemeToggle } from "@/components/settings/theme-toggle";
import { LanguageToggle } from "@/components/settings/language-toggle";
import { OfflineStatusRow } from "@/components/settings/offline-status";
import { SettingRow } from "@/components/settings/setting-row";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { useSyncState } from "@/lib/sync/sync-service";
import { useHydrated } from "@/lib/hooks/use-hydrated";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "—";
const BUILD_DATE = process.env.NEXT_PUBLIC_BUILD_DATE;

export default function SettingsPage() {
  const t = useT();
  const { formatDateTime } = useFormat();
  const { lastSyncAt, error } = useSyncState();
  const hydrated = useHydrated();

  return (
    <div className="app-page gap-8">
      <h1 className="page-title">{t.settings.title}</h1>
      {error && (
        <p role="status" className="text-sm text-destructive">
          {error === "rejected" ? t.settings.syncRejected : t.settings.syncUnavailable}
        </p>
      )}

      <section>
        <h2 className="mb-2 px-1 text-base font-semibold">{t.settings.userInterface}</h2>
        <div className="panel divide-y overflow-hidden">
          <SettingRow icon={Palette} label={t.settings.theme}>
            <ThemeToggle />
          </SettingRow>
          <SettingRow icon={Languages} label={t.settings.language}>
            <LanguageToggle />
          </SettingRow>
        </div>
      </section>

      <section>
        <h2 className="mb-2 px-1 text-base font-semibold">{t.settings.about}</h2>
        <div className="panel divide-y overflow-hidden">
          <SettingRow icon={Info} label={t.settings.version}>{APP_VERSION}</SettingRow>
          <SettingRow icon={CalendarClock} label={t.settings.buildDate}>
            <time dateTime={BUILD_DATE}>{hydrated && BUILD_DATE ? formatDateTime(BUILD_DATE) : "—"}</time>
          </SettingRow>
          <SettingRow icon={RefreshCw} label={t.settings.lastSync}>
            {lastSyncAt ? formatDateTime(lastSyncAt) : t.settings.never}
          </SettingRow>
          <OfflineStatusRow />
        </div>
      </section>
    </div>
  );
}
