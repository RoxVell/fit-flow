"use client";

import { Trophy, Dumbbell, ChartColumnIncreasing, Calculator } from "lucide-react";
import { usePersonalRecords } from "@/lib/hooks/use-data";
import { useFormat } from "@/lib/i18n/use-format";
import { useT } from "@/lib/i18n/use-t";
import { getPrTypeLabels } from "@/lib/workout/pr-labels";
import { getPrImprovement } from "@/lib/workout/pr-improvement";
import { cn } from "@/lib/utils";

const badges = {
  weight: { icon: Dumbbell, color: "bg-brand-soft text-brand [&>svg]:rotate-45" },
  volume: { icon: ChartColumnIncreasing, color: "bg-success-soft text-success" },
  estimated_1rm: { icon: Calculator, color: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
};

export function RecentPRs({ showPercent = false }: { showPercent?: boolean }) {
  const records = usePersonalRecords();
  const t = useT();
  const { formatNumber } = useFormat();
  const prLabels = getPrTypeLabels(t);
  if (!records?.length) return null;

  const latest = [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  return (
    <section className="panel px-4 pt-3 pb-2">
      <h2 className="mb-2 flex items-center gap-2 text-base font-semibold">
        <Trophy className="size-5 text-brand" />
        {t.dashboard.recentPRs}
      </h2>
      <ul className="divide-y">
        {latest.map((pr) => {
          const { icon: Icon, color } = badges[pr.type];
          const delta = getPrImprovement(pr, records);
          return (
            <li key={pr.id} className="flex min-h-[50px] items-center gap-2.5 py-1">
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", color)}>
                <Icon className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-tight font-medium [overflow-wrap:anywhere]">{pr.exerciseName}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{prLabels[pr.type]}</p>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p className="text-sm font-semibold">{formatNumber(pr.value)} {t.dashboard.kg}</p>
                {delta && (
                  <p className="text-xs font-medium text-success">
                    +{formatNumber(delta.absolute)} {t.dashboard.kg}
                    {showPercent && delta.percent !== null && ` (+${formatNumber(Math.round(delta.percent * 10) / 10)}%)`}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
