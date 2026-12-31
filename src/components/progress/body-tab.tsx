"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { chartAxisProps, chartGridProps, chartTooltipProps } from "@/components/charts/chart-style";
import { ChartPeriodSelector } from "@/components/charts/chart-period-selector";
import { BodyMeasurementHistory } from "@/components/progress/body-measurement-history";
import { useDailyBodyViews } from "@/lib/hooks/use-data";
import { BODY_METRIC_FIELDS, type BodyMetricField } from "@/lib/body-measurements/metrics";
import { DEFAULT_CHART_PERIOD, filterByPeriod, type ChartPeriod } from "@/lib/charts/periods";
import { useChartPeriods } from "@/lib/charts/use-chart-periods";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";

const COLORS: Record<BodyMetricField, string> = {
  weight: "var(--primary)",
  chest: "var(--primary)",
  waist: "#22c55e",
  leftArm: "#f59e0b",
  rightArm: "#ef4444",
  leftThigh: "#8b5cf6",
  rightThigh: "#06b6d4",
  leftCalf: "#ec4899",
  rightCalf: "#14b8a6",
};

export function BodyTab() {
  const router = useRouter();
  const dailyViews = useDailyBodyViews();
  const t = useT();
  const { formatShortDate, formatNumber } = useFormat();
  const [period, setPeriod] = useState<ChartPeriod>(DEFAULT_CHART_PERIOD);
  const periods = useChartPeriods();

  const chartData = useMemo(() => {
    if (!dailyViews) return undefined;
    return filterByPeriod(dailyViews, period).map((view) => ({
      ...view,
      date: formatShortDate(view.date),
    }));
  }, [dailyViews, period, formatShortDate]);

  const available = BODY_METRIC_FIELDS.filter((field) => chartData?.some((day) => day[field] != null));
  const charts = [
    { title: t.progress.weightChart, weight: true, fields: available.filter((field) => field === "weight") },
    { title: t.progress.measurementsChart, weight: false, fields: available.filter((field) => field !== "weight") },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <ChartPeriodSelector period={period} onChange={setPeriod} labels={periods} />
        <Button size="sm" className="h-8 gap-1 px-2 text-xs" onClick={() => router.push("/progress/body/log")}>
          <Plus className="size-3.5" />
          {t.progress.logMeasurement}
        </Button>
      </div>

      {dailyViews && !available.length && (
        <p className="panel p-4 text-center text-sm text-muted-foreground">
          {dailyViews.length ? t.progress.periodEmpty : t.progress.noMeasurementsYet}
        </p>
      )}

      {charts.filter(({ fields }) => fields.length > 0).map(({ title, weight, fields }) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={weight ? "h-48" : "h-64"}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 6, left: 0, bottom: 5 }}>
                  <CartesianGrid {...chartGridProps} vertical={false} />
                  <XAxis dataKey="date" {...chartAxisProps} />
                  <YAxis
                    {...chartAxisProps}
                    width="auto"
                    tickFormatter={formatNumber}
                    domain={weight ? ["dataMin - 2", "dataMax + 2"] : undefined}
                  />
                  <Tooltip {...chartTooltipProps} formatter={(value) => formatNumber(Number(value))} />
                  {fields.map((field) => (
                    <Line
                      isAnimationActive={false}
                      key={field}
                      type="monotone"
                      dataKey={field}
                      connectNulls
                      stroke={COLORS[field]}
                      strokeWidth={2}
                      dot={{ fill: COLORS[field], r: weight ? 3 : 2 }}
                      name={t.progress.bodyMeasurements[field]}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {!weight && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                {fields.map((field) => (
                  <div key={field} className="flex items-center gap-1.5">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: COLORS[field] }} />
                    <span className="text-xs text-muted-foreground">{t.progress.bodyMeasurements[field]}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <BodyMeasurementHistory />
    </div>
  );
}
