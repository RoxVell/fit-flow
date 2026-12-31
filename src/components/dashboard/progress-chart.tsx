"use client";

import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useWorkoutLogs } from "@/lib/hooks/use-data";
import { chartAxisProps, chartGridProps, chartTooltipProps } from "@/components/charts/chart-style";
import { ChartPeriodSelector } from "@/components/charts/chart-period-selector";
import { PeriodChangeIndicator } from "@/components/charts/period-change-indicator";
import { computeFocusDomain, computePeriodChange } from "@/lib/charts/domain";
import { DEFAULT_CHART_PERIOD, type ChartPeriod } from "@/lib/charts/periods";
import { useChartPeriods } from "@/lib/charts/use-chart-periods";
import {
  buildWeeklyExerciseBest1RM,
  buildPerExerciseBaseline,
  computeOverallProgressSeries,
  filterWeeksByPeriod,
  getSortedWeeks,
} from "@/lib/charts/weekly-progress";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";

export function ProgressChart() {
  const logs = useWorkoutLogs(200);
  const [period, setPeriod] = useState<ChartPeriod>(DEFAULT_CHART_PERIOD);
  const t = useT();
  const { formatShortDate, formatNumber } = useFormat();

  const periods = useChartPeriods();

  const { chartData, periodChange } = useMemo(() => {
    if (!logs || logs.length === 0) return { chartData: null, periodChange: null };

    const weeksMap = buildWeeklyExerciseBest1RM(logs);
    const sortedWeeks = getSortedWeeks(weeksMap);
    if (sortedWeeks.length < 2) return { chartData: null, periodChange: null };

    const filteredWeeks = filterWeeksByPeriod(sortedWeeks, period);
    if (filteredWeeks.length < 2) return { chartData: [], periodChange: null };

    const baseline = buildPerExerciseBaseline(filteredWeeks);
    const data = computeOverallProgressSeries(filteredWeeks, baseline, formatShortDate);
    return {
      chartData: data,
      periodChange: computePeriodChange(data.map((d) => d.progress)),
    };
  }, [logs, period, formatShortDate]);

  const yDomain = useMemo(() => {
    if (!chartData?.length) return undefined;
    return computeFocusDomain(chartData.map((d) => d.progress));
  }, [chartData]);

  if (!chartData) return null;

  const isPositive = (periodChange?.percent ?? 0) >= 0;
  const strokeColor = isPositive ? "var(--success)" : "var(--destructive)";

  return (
    <div className="panel p-4 max-[380px]:p-3">
      <div className="flex flex-wrap items-start justify-between gap-1">
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-tight max-[404px]:text-sm">{t.progress.generalProgress}</h2>
          {periodChange && (
            <PeriodChangeIndicator
              change={periodChange}
              variant="percent-points"
              className="mt-1 max-[415px]:text-xl"
            />
          )}
        </div>
        <ChartPeriodSelector period={period} onChange={setPeriod} labels={periods} />
      </div>
      {periodChange ? (
        <>
          <p className="mb-2 text-xs text-muted-foreground">{t.progress.periodHint}</p>
          <div className="h-28">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid {...chartGridProps} vertical={false} />
                <XAxis
                  dataKey="week" tickMargin={10} padding={{ left: 4, right: 4 }}
                  {...chartAxisProps}
                />
                <YAxis
                  {...chartAxisProps}
                  width="auto"
                  domain={yDomain}
                  tickFormatter={(v) => `${formatNumber(v)}%`}
                />
                <Tooltip
                  {...chartTooltipProps}
                  formatter={(value) => [`${formatNumber(Number(value))}%`, t.progress.title]}
                />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="progress"
                  stroke={strokeColor}
                  strokeWidth={2}
                  fill={isPositive ? "var(--success-soft)" : strokeColor}
                  fillOpacity={isPositive ? 1 : 0.1}
                  dot={{ fill: strokeColor, stroke: "var(--card)", strokeWidth: 1.5, r: 3.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <p className="py-5 text-center text-sm text-muted-foreground">{t.progress.periodEmpty}</p>
      )}
    </div>
  );
}
