import type { PersonalRecord } from "@/lib/db/types";
import { useFormat } from "@/lib/i18n/use-format";
import { useT } from "@/lib/i18n/use-t";
import { getPrImprovement } from "@/lib/workout/pr-improvement";

export function PrImprovement({ record, history }: {
  record: PersonalRecord;
  history: PersonalRecord[];
}) {
  const { formatNumber } = useFormat();
  const t = useT();
  const improvement = getPrImprovement(record, history);
  if (!improvement) return null;
  const { absolute, percent } = improvement;
  return (
    <div className="flex flex-wrap justify-between gap-x-2 text-sm tabular-nums">
      <span className="text-muted-foreground">
        {t.workout.previousValue} {formatNumber(record.value - absolute)} {t.dashboard.kg}
      </span>
      <span className="ml-auto font-medium text-success">
        +{formatNumber(absolute)} {t.dashboard.kg}
        {percent !== null && <span> · +{formatNumber(Math.round(percent * 10) / 10)}%</span>}
      </span>
    </div>
  );
}
