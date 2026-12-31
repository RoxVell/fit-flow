"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardioForm } from "@/components/cardio/cardio-form";
import { useCardioSessions } from "@/lib/hooks/use-data";
import { formatDuration } from "@/lib/utils/calculations";
import { useFormat } from "@/lib/i18n/use-format";
import { useT } from "@/lib/i18n/use-t";

export default function CardioPage() {
  const router = useRouter();
  const sessions = useCardioSessions();
  const t = useT();
  const { locale, formatShortDate, formatNumber } = useFormat();

  return (
    <div className="app-page">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label={t.programs.back} onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="page-title">{t.cardio.title}</h1>
      </div>

      <CardioForm onSuccess={() => router.push("/dashboard")} />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          {t.cardio.history}
        </h2>
        {sessions?.length === 0 && <p className="panel p-4 text-center text-sm text-muted-foreground">{t.cardio.empty}</p>}
        {sessions?.map((s) => (
          <article key={s.id} className="flex items-center justify-between rounded-xl border bg-card px-3 py-2">
            <div>
              <p className="flex flex-wrap items-baseline gap-x-3 text-sm font-medium">
                {t.cardio.types[s.type]}
                <time dateTime={s.date} className="text-xs font-normal text-muted-foreground">{formatShortDate(s.date)}</time>
              </p>
              <p className="text-xs text-muted-foreground">
                {formatNumber(s.distance)} {t.cardio.kmUnit} · {formatDuration(s.duration / 60, locale)}
              </p>
            </div>
            {s.avgHeartRate != null && (
              <span className="text-sm text-muted-foreground">
                {s.avgHeartRate} {t.cardio.bpmUnit}
              </span>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
