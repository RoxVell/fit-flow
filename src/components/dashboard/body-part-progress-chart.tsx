"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useWorkoutLogs } from "@/lib/hooks/use-data";
import { useExerciseManifest } from "@/lib/hooks/use-exercise-library";
import { chartAxisProps, chartGridProps, chartTooltipProps } from "@/components/charts/chart-style";
import { ChartPeriodSelector } from "@/components/charts/chart-period-selector";
import { BODY_PART_CHART_COLORS } from "@/lib/charts/body-part-colors";
import { computeFocusDomain, type PeriodChange } from "@/lib/charts/domain";
import { DEFAULT_CHART_PERIOD, type ChartPeriod } from "@/lib/charts/periods";
import { useChartPeriods } from "@/lib/charts/use-chart-periods";
import {
  buildWeeklyExerciseBest1RM,
  buildPerExerciseBaseline,
  collectNumericValues,
  computeBodyPartChartChanges,
  computeBodyPartProgressSeries,
  computeExerciseProgressSummaries,
  filterWeeksByPeriod,
  getSortedWeeks,
  type ExerciseProgressSummary,
} from "@/lib/charts/weekly-progress";
import { pickLocalized } from "@/lib/exercises/locale";
import { BODY_PART_LABELS, labelFor } from "@/lib/exercises/labels";
import type { BodyPart } from "@/lib/exercises/types";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { cn } from "@/lib/utils";

function ChangeBadge({ value }: { value: number }) {
  const { formatNumber } = useFormat();
  return (
    <span className={cn(
      "text-right text-xs font-medium whitespace-nowrap tabular-nums",
      value > 0 ? "text-success" : value < 0 ? "text-destructive" : "text-muted-foreground"
    )}>
      {value > 0 ? "+" : ""}{formatNumber(value)}%
    </span>
  );
}

export function BodyPartProgressChart() {
  const logs = useWorkoutLogs(200);
  const { manifest } = useExerciseManifest();
  const [period, setPeriod] = useState<ChartPeriod>(DEFAULT_CHART_PERIOD);
  const [expandedBodyPart, setExpandedBodyPart] = useState<BodyPart | null>(null);
  const t = useT();
  const { formatShortDate, formatNumber, locale } = useFormat();
  const periods = useChartPeriods();

  const chartModel = useMemo(() => {
    if (!logs?.length || !manifest) return null;

    const exerciseBodyPart = new Map(
      manifest.map((item) => [item.id, item.bodyPart] as const)
    );
    const exerciseNames = new Map(
      manifest.map((item) => [item.id, pickLocalized(item.name, locale)] as const)
    );

    const weeksMap = buildWeeklyExerciseBest1RM(logs);
    const sortedWeeks = getSortedWeeks(weeksMap);
    if (sortedWeeks.length < 2) return null;

    const filteredWeeks = filterWeeksByPeriod(sortedWeeks, period);
    // Use the same first week for the line and each exercise shown beneath it.
    const baseline = buildPerExerciseBaseline(filteredWeeks);
    const series = computeBodyPartProgressSeries(
      filteredWeeks,
      baseline,
      exerciseBodyPart,
      formatShortDate
    );

    const exerciseSummaries = new Map<BodyPart, ExerciseProgressSummary[]>();
    for (const bodyPart of series.bodyParts) {
      exerciseSummaries.set(
        bodyPart,
        computeExerciseProgressSummaries(
          filteredWeeks,
          baseline,
          exerciseBodyPart,
          bodyPart
        )
      );
    }

    return {
      chartData: series.chartData,
      bodyParts: series.bodyParts,
      bodyPartChartChanges: computeBodyPartChartChanges(
        series.chartData,
        series.bodyParts
      ),
      exerciseSummaries,
      exerciseNames,
    };
  }, [logs, manifest, period, formatShortDate, locale]);

  const yDomain = useMemo(() => {
    if (!chartModel?.chartData.length || chartModel.bodyParts.length === 0) return undefined;
    return computeFocusDomain(
      collectNumericValues(chartModel.chartData, chartModel.bodyParts)
    );
  }, [chartModel]);

  if (!chartModel) return null;

  const { chartData, bodyParts, bodyPartChartChanges, exerciseSummaries, exerciseNames } =
    chartModel;

  const selected = expandedBodyPart && bodyParts.includes(expandedBodyPart) ? expandedBodyPart : null;
  const toggleBodyPart = (bodyPart: BodyPart) => {
    setExpandedBodyPart((current) => (current === bodyPart ? null : bodyPart));
  };

  return (
    <section aria-label={t.progress.bodyPartProgress} className="panel p-4 max-[380px]:p-3">
      <div className="mb-1 flex flex-wrap items-start justify-between gap-1">
        <h2 className="flex-1 basis-28 text-sm font-medium">{t.progress.bodyPartProgress}</h2>
        <ChartPeriodSelector period={period} onChange={setPeriod} labels={periods} />
      </div>
      {!bodyParts.length ? (
        <p className="py-5 text-center text-sm text-muted-foreground">{t.progress.periodEmpty}</p>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <p>{t.progress.bodyPartChartHint}</p>
            {!selected && <p className="text-right">{t.progress.chooseBodyPart}</p>}
          </div>
          <div className="h-52 outline-none">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 6, right: 6, left: 0, bottom: 5 }}>
                <CartesianGrid {...chartGridProps} vertical={false} />
                <XAxis
                  dataKey="week"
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
                  formatter={(value, name) => [
                    `${formatNumber(Number(value))}%`,
                    labelFor(BODY_PART_LABELS, String(name), locale),
                  ]}
                />
                {bodyParts.map((bodyPart) => (
                  <Line
                    isAnimationActive={false}
                    key={bodyPart}
                    type="monotone"
                    dataKey={bodyPart}
                    stroke={BODY_PART_CHART_COLORS[bodyPart]}
                    strokeWidth={selected === bodyPart ? 2.5 : 2}
                    dot={false}
                    connectNulls
                    hide={selected !== null && selected !== bodyPart}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {bodyParts.map((bodyPart) => (
              <button
                key={bodyPart}
                type="button"
                aria-pressed={selected === bodyPart}
                onClick={() => toggleBodyPart(bodyPart)}
                className="flex min-h-7 items-center gap-1.5 text-xs text-muted-foreground"
              >
                <span
                  className={cn("size-2.5 rounded-full", selected && selected !== bodyPart && "opacity-50")}
                  style={{ backgroundColor: BODY_PART_CHART_COLORS[bodyPart] }}
                />
                {labelFor(BODY_PART_LABELS, bodyPart, locale)}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            {bodyParts.map((bodyPart) => {
              const chartChange: PeriodChange | null | undefined =
                bodyPartChartChanges.get(bodyPart);
              const isExpanded = selected === bodyPart;
              const exercises = exerciseSummaries.get(bodyPart) ?? [];

              return (
                <div key={bodyPart} className="overflow-hidden rounded-lg border bg-muted/20">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleBodyPart(bodyPart)}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-muted/40"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: BODY_PART_CHART_COLORS[bodyPart] }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {labelFor(BODY_PART_LABELS, bodyPart, locale)}
                    </span>
                    {chartChange ? <ChangeBadge value={chartChange.percent} /> : null}
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        isExpanded && "rotate-180"
                      )}
                    />
                  </button>

                  {isExpanded ? (
                    <div className="grid grid-cols-[minmax(0,1fr)_max-content_max-content] items-center gap-x-2 gap-y-3 border-t px-3 py-3 text-sm max-[380px]:text-xs">
                      {exercises.map((exercise) => (
                        <div className="col-span-full grid grid-cols-subgrid items-center" key={exercise.exerciseId}>
                          <span className="text-muted-foreground [overflow-wrap:anywhere]">
                            {exerciseNames.get(exercise.exerciseId) ?? t.workout.unknownExercise}
                          </span>
                          <span className="text-right font-medium tabular-nums">
                            {exercise.current !== null && `${formatNumber(exercise.current)}%`}
                          </span>
                          {exercise.change && <ChangeBadge value={exercise.change.percent} />}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
