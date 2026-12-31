"use client";

import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useT } from "@/lib/i18n/use-t";
import { useHydrated } from "@/lib/hooks/use-hydrated";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useT();
  const mounted = useHydrated();

  const themes = [
    { value: "system", label: t.settings.themeSystem, icon: Monitor },
    { value: "dark", label: t.settings.themeDark, icon: Moon },
    { value: "light", label: t.settings.themeLight, icon: Sun },
  ];

  return (
    <div className="flex items-center gap-4 max-[400px]:gap-2">
      <span>{mounted && themes.find((item) => item.value === theme)?.label}</span>
      <SegmentedTabs
        variant="card"
        ariaLabel={t.settings.theme}
        items={themes.map((item) => ({
          value: item.value,
          label: <item.icon className="h-4 w-4" aria-hidden />,
          ariaLabel: item.label,
        }))}
        value={mounted ? theme : undefined}
        onChange={setTheme}
        equalWidth={false}
        truncate={false}
        buttonClassName="h-9 w-11 max-[375px]:w-9 px-1"
      />
    </div>
  );
}
