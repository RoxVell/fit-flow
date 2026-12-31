"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { chartAxisProps, chartGridProps, chartTooltipProps } from "@/components/charts/chart-style";
import { ChartPeriodSelector } from "@/components/charts/chart-period-selector";
import { PeriodChangeIndicator } from "@/components/charts/period-change-indicator";
import { ExercisePickerDialog } from "@/components/exercises/exercise-picker-dialog";
import { ExerciseThumbnail } from "@/components/exercises/exercise-thumbnail";
import {
  useExerciseProgressHistory,
  useExercise,
} from "@/lib/hooks/use-data";
import type { ExerciseHistoryPoint } from "@/lib/workout/exercise-stats";
import { useExerciseUsageCounts } from "@/lib/hooks/use-exercise-usage";
import { HistoryAccordion } from "@/components/progress/history-accordion";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { computeFocusDomain, computePeriodChange } from "@/lib/charts/domain";
import { DEFAULT_CHART_PERIOD, filterByPeriod, type ChartPeriod } from "@/lib/charts/periods";
import { useChartPeriods } from "@/lib/charts/use-chart-periods";

export function ExercisesTab() {
  const t = useT();
  const usageCounts = useExerciseUsageCounts();
  const [requestedId, setRequestedId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [chartType, setChartType] = useState<"1rm" | "volume">("1rm");
  const [period, setPeriod] = useState<ChartPeriod>(DEFAULT_CHART_PERIOD);

  const usedExerciseIds = useMemo(() => {
    if (!usageCounts) return undefined;
    return [...usageCounts.entries()]
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);
  }, [usageCounts]);

  const selectedId = requestedId && usedExerciseIds?.includes(requestedId)
    ? requestedId
    : usedExerciseIds?.[0] ?? null;

  const progress = useExerciseProgressHistory(selectedId ?? "");
  const selectedExercise = useExercise(selectedId ?? "");

  const hasUsedExercises = usedExerciseIds && usedExerciseIds.length > 0;

  return (
    <div className="space-y-4">
      {hasUsedExercises ? (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex w-full items-center gap-3 panel p-3 text-left transition-colors hover:bg-accent/50 active:bg-accent/80"
        >
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">
            <ExerciseThumbnail
              src={selectedExercise?.imageUrl ?? null}
              alt=""
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium [overflow-wrap:anywhere]">
              {selectedExercise?.name ?? "…"}
            </p>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      ) : usedExerciseIds && (
        <div className="panel p-4 text-center text-sm text-muted-foreground">
          {t.progress.exerciseEmpty}
        </div>
      )}

      <ExercisePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title={t.progress.exerciseProgress}
        onlyUsed
        onSelect={setRequestedId}
        emptyMessage={t.progress.noData}
      />

      {selectedId && (
        <>
          <ExerciseProgressChart
            history={progress?.history} chartType={chartType} period={period}
            onChartTypeChange={setChartType} onPeriodChange={setPeriod}
          />
          <HistoryAccordion key={selectedId} sessions={progress?.detailedHistory ?? []} />
        </>
      )}
    </div>
  );
}

function ExerciseProgressChart({
  history,
  chartType,
  period,
  onChartTypeChange,
  onPeriodChange,
}: {
  history: ExerciseHistoryPoint[] | undefined;
  chartType: "1rm" | "volume";
  period: ChartPeriod;
  onChartTypeChange: (chartType: "1rm" | "volume") => void;
  onPeriodChange: (period: ChartPeriod) => void;
}) {
  const t = useT();
  const { formatShortDate, formatNumber } = useFormat();
  const periods = useChartPeriods();
  const unit = t.dashboard.kg;
  const chartData = useMemo(() => {
    if (!history) return undefined;

    const filtered = filterByPeriod(
      history,
      period
    );

    return filtered.map((h) => ({
      date: formatShortDate(h.date),
      estimated1RM: Math.round(h.estimated1RM * 10) / 10,
      volume: Math.round(h.volume),
    }));
  }, [history, period, formatShortDate]);

  const dataKey = chartType === "1rm" ? "estimated1RM" : "volume";

  const values = chartData?.map((point) => point[dataKey]) ?? [];
  const yDomain = values.length ? computeFocusDomain(values) : undefined;
  const periodChange = computePeriodChange(values);

  const metric = chartType === "1rm" ? t.progress.estimatedMax : t.progress.exerciseVolume;

  return (
    <Card>
      <CardHeader className="gap-2 max-[380px]:px-3">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <CardTitle className="text-sm font-medium max-[405px]:text-xs">{metric}</CardTitle>
          <ChartPeriodSelector period={period} onChange={onPeriodChange} labels={periods} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {periodChange && <PeriodChangeIndicator change={periodChange} unit={unit} />}
          <Tabs
            className="ml-auto"
            value={chartType}
            onValueChange={(v) => onChartTypeChange(v as typeof chartType)}
          >
            <TabsList className="group-data-horizontal/tabs:h-9">
              <TabsTrigger value="1rm" className="px-2 text-xs data-active:bg-card">
                {t.progress.shortMax}
              </TabsTrigger>
              <TabsTrigger value="volume" className="px-2 text-xs data-active:bg-card">
                {t.progress.chartVolume}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent className="max-[380px]:px-3">
        <div className="h-48 outline-none">
          {chartData && chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid {...chartGridProps} vertical={false} />
                <XAxis dataKey="date" {...chartAxisProps} />
                <YAxis {...chartAxisProps} width="auto" domain={yDomain} tickFormatter={formatNumber} />
                <Tooltip
                  {...chartTooltipProps}
                  formatter={(value) => [`${formatNumber(Number(value))} ${unit}`, metric]}
                  cursor={chartType === "volume" ? { fill: "var(--color-muted)" } : chartTooltipProps.cursor}
                />
                {chartType === "1rm" ? (
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="estimated1RM"
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                    dot={{ fill: "var(--color-primary)", r: 3 }}
                  />
                ) : (
                  <Bar isAnimationActive={false} maxBarSize={56} dataKey="volume" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {t.progress.periodEmpty}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
