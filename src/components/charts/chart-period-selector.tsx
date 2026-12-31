"use client";

import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { ChartPeriod } from "@/lib/charts/periods";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

interface ChartPeriodSelectorProps {
  period: ChartPeriod;
  onChange: (period: ChartPeriod) => void;
  labels: { value: ChartPeriod; label: string }[];
  className?: string;
}

export function ChartPeriodSelector({
  period,
  onChange,
  labels,
  className,
}: ChartPeriodSelectorProps) {
  const t = useT();
  return (
    <SegmentedTabs
      variant="card"
      items={labels}
      value={period}
      onChange={onChange}
      ariaLabel={t.progress.periodSelector}
      equalWidth={false}
      truncate={false}
      className={cn("shrink-0 rounded-2xl p-1", className)}
      buttonClassName="min-h-6 px-2 py-0.5 text-xs max-[405px]:px-1.5 max-[370px]:px-1"
    />
  );
}
