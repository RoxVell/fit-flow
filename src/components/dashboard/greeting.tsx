import { useFormat } from "@/lib/i18n/use-format";
import { useT } from "@/lib/i18n/use-t";

export function Greeting({ today, showDate }: { today: Date; showDate: boolean }) {
  const t = useT();
  const { locale } = useFormat();
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <h1 className="page-title">{t.dashboard.greeting}</h1>
      {showDate && (
        <time className="text-[14px] text-muted-foreground first-letter:uppercase max-[380px]:text-xs">
          {today.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long" })}
        </time>
      )}
    </header>
  );
}
