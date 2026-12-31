"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, Download, Pencil, Trash2 } from "lucide-react";
import { useCompletedWorkoutLogs } from "@/lib/hooks/use-data";
import { useExerciseLookup } from "@/lib/hooks/use-exercise-lookup";
import { formatDuration } from "@/lib/utils/calculations";
import { volume } from "@/lib/training-metrics";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/lib/i18n/locale-context";
import {
  getCompletedWorkoutLogsInRange,
  removeWorkoutLog,
} from "@/lib/repositories/workouts";
import type { WorkoutLogEntity } from "@/lib/db/types";
import { atStartOfDay, atEndOfDay } from "@/lib/utils/date";
import { WorkoutEditSheet } from "@/components/workout/workout-edit-sheet";
import {
  buildWorkoutLogsCsv,
  createWorkoutExportRange,
  getWorkoutExportFilename,
  type WorkoutExportPreset,
} from "@/lib/workout/export-csv";
import { buildWorkoutReport } from "@/lib/workout/analysis";

const PAGE_SIZE = 8;
const PREVIEW_LIMIT = 5;

const WORKOUT_ROW_GRID =
  "grid grid-cols-[3.9rem_minmax(0,1fr)_3.6rem_4.75rem_1rem] items-center gap-1.5 max-[400px]:grid-cols-[3.55rem_minmax(0,1fr)_3.25rem_4.2rem_0.85rem] max-[400px]:gap-1 max-[400px]:px-2 max-[400px]:text-xs";

const EXPORT_PRESETS: WorkoutExportPreset[] = ["1m", "3m", "6m", "custom"];

function getDurationMinutes({ durationSeconds, startedAt, endedAt }: WorkoutLogEntity) {
  if (durationSeconds !== undefined) return Math.floor(durationSeconds / 60);
  if (!endedAt) return null;
  const ms = new Date(endedAt).getTime() - new Date(startedAt).getTime();
  return Math.max(1, Math.round(ms / 60000));
}

function downloadExport(filename: string, content: string, format: "csv" | "json") {
  const blob = new Blob([format === "csv" ? "\uFEFF" : "", content], {
    type: format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function WorkoutHistory({ preview = false }: { preview?: boolean } = {}) {
  const t = useT();
  const { formatShortDate, formatNumber, locale } = useFormat();
  const { getName } = useExerciseLookup();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const logs = useCompletedWorkoutLogs(preview ? PREVIEW_LIMIT : limit + 1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingLog, setEditingLog] = useState<WorkoutLogEntity | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const hasMore = !preview && !!logs && logs.length > limit;

  if (logs === undefined || logs.length === 0) {
    return <WorkoutHistoryPlaceholder loading={logs === undefined} preview={preview} />;
  }

  const deleteTarget = logs.find((log) => log.id === deleteId);
  const handleDelete = async () => {
    if (!deleteId || deleting) return;
    setDeleting(true);
    try {
      await removeWorkoutLog(deleteId);
      setDeleteId(null);
      setExpandedId((current) => current === deleteId ? null : current);
    } catch (err) {
      console.warn("[workout-history] delete failed", err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="panel overflow-hidden">
        <div className="flex items-center gap-2 px-4 pt-3 pb-2 max-[380px]:px-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">
            {preview ? t.dashboard.recentWorkouts : t.workout.historyTitle}
          </h2>
          {!preview && (
            <Button
              variant="secondary"
              className="ml-auto bg-brand-soft text-sm text-brand max-[380px]:text-xs"
              aria-expanded={exportOpen}
              onClick={() => setExportOpen(!exportOpen)}
            >
              {exportOpen ? t.workout.collapse : t.workout.exportButton}
            </Button>
          )}
        </div>
        {exportOpen && <WorkoutExportControls />}
        <div
          className={cn(
            WORKOUT_ROW_GRID,
            "border-b px-4 py-2 text-xs text-muted-foreground"
          )}
        >
          <span>{t.dashboard.date}</span>
          <span className="min-w-0 max-[360px]:text-[10px] max-[350px]:tracking-tighter">{t.dashboard.session}</span>
          <span className="text-right">{t.dashboard.time}</span>
          <span className="text-right">{t.dashboard.volume}</span>
          <span />
        </div>
        <div className="divide-y divide-border/50">
          {(hasMore ? logs.slice(0, limit) : logs).map((log) => {
            const duration = getDurationMinutes(log);
            const completedExercises = log.exercises
              .map((exercise) => ({
                ...exercise,
                sets: exercise.sets.filter((set) => set.completed).sort((a, b) => a.setOrder - b.setOrder),
              }))
              .filter((exercise) => exercise.sets.length > 0);
            const totalVolume = completedExercises.reduce((sum, exercise) => sum + volume(exercise.sets), 0);
            const isOpen = expandedId === log.id;

            return (
              <div key={log.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : log.id)}
                  className={cn(
                    WORKOUT_ROW_GRID,
                    "w-full px-4 py-2.5 text-left text-sm hover:bg-muted/20"
                  )}
                >
                  <span className="truncate text-muted-foreground">
                    {formatShortDate(log.startedAt)}
                  </span>
                  <span className="font-medium [overflow-wrap:anywhere]">
                    {log.sessionName || t.dashboard.workoutFallback}
                  </span>
                  <span className="text-right leading-tight text-muted-foreground">
                    {duration != null
                      ? formatDuration(duration, locale)
                      : t.common.emDash}
                  </span>
                  <span className="text-right leading-tight font-medium tabular-nums [overflow-wrap:anywhere]">
                    {totalVolume > 0
                      ? `${formatNumber(totalVolume)} ${t.dashboard.kg}`
                      : t.common.emDash}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>

                <div
                  inert={!isOpen}
                  className={cn(
                    "grid transition-all duration-200",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="space-y-3 border-t border-border/50 px-4 py-3">
                      {completedExercises.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {t.workout.noCompletedSets}
                        </p>
                      ) : (
                        completedExercises.map((exercise) => (
                          <div key={exercise.id}>
                            <div className="mb-1 flex flex-wrap items-center gap-1.5">
                              <p className="text-xs font-medium">
                                {getName(exercise.exerciseId, exercise.exercise?.name ?? t.workout.unknownExercise)}
                              </p>
                              {exercise.excludeFromStats ? (
                                <span className="rounded-full border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                  {t.workout.excludedFromStats}
                                </span>
                              ) : null}
                            </div>
                            {exercise.notes?.trim() ? (
                              <p className="mb-1 pl-2 text-xs italic text-muted-foreground">
                                {exercise.notes.trim()}
                              </p>
                            ) : null}
                            <div className="space-y-0.5 pl-2">
                              {exercise.sets.map((set, index) => (
                                <div
                                  key={set.id}
                                  className="grid grid-cols-[auto_1fr] gap-2 text-xs text-muted-foreground"
                                >
                                  <span className="w-4 text-right tabular-nums text-muted-foreground">
                                    {index + 1}
                                  </span>
                                  <span className="tabular-nums text-foreground">
                                    {formatNumber(set.weight)} {t.dashboard.kg} ×{" "}
                                    {set.reps}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                      {!preview && (
                        <div className="flex gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1 gap-1.5"
                            onClick={() => setEditingLog(log)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {t.workout.editWorkout}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1 gap-1.5 text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(log.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t.workout.deleteWorkout}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {preview ? (
          <div className="border-t px-4 py-3">
            <Link
              href="/workout?tab=history"
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              {t.dashboard.viewAllWorkouts}
            </Link>
          </div>
        ) : hasMore ? (
          <div className="border-t px-4 py-3">
            <Button className="h-10 w-full bg-brand-soft text-brand" variant="secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
              {t.workout.showMore}
            </Button>
          </div>
        ) : null}
      </div>

      {!preview && (
        <>
          <WorkoutEditSheet
            log={editingLog}
            open={editingLog !== null}
            onOpenChange={(open) => {
              if (!open) setEditingLog(null);
            }}
          />

          <ConfirmDialog
            open={deleteId !== null}
            onOpenChange={(open) => {
              if (!open) setDeleteId(null);
            }}
            title={t.workout.deleteConfirmTitle}
            description={t.workout.deleteConfirmDesc}
            confirmLabel={t.workout.deleteWorkout}
            cancelLabel={t.workout.cancel}
            pendingLabel={t.workout.deleting}
            destructive
            pending={deleting}
            onConfirm={handleDelete}
          >
            {deleteTarget && (
              <p className="text-sm text-muted-foreground">
                {deleteTarget.sessionName || t.dashboard.workoutFallback} ·{" "}
                {formatShortDate(deleteTarget.startedAt)}
              </p>
            )}
          </ConfirmDialog>
        </>
      )}
    </>
  );
}

function WorkoutHistoryPlaceholder({
  loading,
  preview,
}: {
  loading: boolean;
  preview: boolean;
}) {
  const t = useT();
  if (preview) return null;
  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card px-4 py-12 text-center">
      <CalendarDays className="h-10 w-10 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{t.workout.noHistory}</p>
    </div>
  );
}

function WorkoutExportControls() {
  const t = useT();
  const locale = useLocale();
  const [exportPreset, setExportPreset] = useState<WorkoutExportPreset>("1m");
  const [range, setRange] = useState(() => createWorkoutExportRange("1m"));
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handlePresetChange = (preset: WorkoutExportPreset) => {
    setExportPreset(preset);
    setExportError(null);
    if (preset === "custom") return;
    setRange(createWorkoutExportRange(preset));
  };

  const handleExport = async (format: "csv" | "json") => {
    if (exporting) return;
    const { from, to } = range;
    if (from.getTime() > to.getTime()) {
      setExportError(t.workout.exportInvalidRange);
      return;
    }
    setExporting(true);
    setExportError(null);
    try {
      const logs = await getCompletedWorkoutLogsInRange(from, to);
      if (!logs.length) {
        setExportError(t.workout.exportEmpty);
        return;
      }
      const filename = getWorkoutExportFilename(range);
      if (format === "csv") {
        downloadExport(filename, buildWorkoutLogsCsv(logs), format);
      } else {
        const json = JSON.stringify(buildWorkoutReport(logs, range), null, 2);
        downloadExport(filename.replace(/\.csv$/, ".json"), json, format);
      }
    } catch (err) {
      console.warn("[workout-history] export failed", err);
      setExportError(t.workout.exportFailed);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3 px-4 pb-4">
      <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
        <p className="text-xs font-medium text-muted-foreground">
          {t.workout.exportTitle}
        </p>
        <SegmentedTabs
          variant="card"
          className="w-full justify-between max-[365px]:grid max-[365px]:grid-cols-2"
          ariaLabel={t.workout.exportPeriod}
          truncate={false}
          equalWidth={false}
          items={EXPORT_PRESETS.map((preset) => ({
            value: preset,
            label: t.workout.exportPresets[preset],
          }))}
          value={exportPreset}
          onChange={handlePresetChange}
          buttonClassName="px-1.5 py-1.5 text-xs max-[405px]:px-1 max-[405px]:text-[11px]"
        />
        {exportPreset === "custom" && (
          <div className="grid grid-cols-2 gap-2 max-[345px]:grid-cols-1">
            {(["from", "to"] as const).map((bound) => (
              <div key={bound} className="space-y-1">
                <label htmlFor={`export-${bound}`} className="text-xs text-muted-foreground">
                  {bound === "from" ? t.workout.exportFrom : t.workout.exportTo}
                </label>
                <DatePicker
                  compact
                  id={`export-${bound}`}
                  value={range[bound]}
                  locale={locale}
                  onChange={(date) => {
                    const value = bound === "from" ? atStartOfDay(date) : atEndOfDay(date);
                    setRange((current) => ({ ...current, [bound]: value }));
                    setExportError(null);
                  }}
                />
              </div>
            ))}
          </div>
        )}
        {exportError && (
          <p className="text-xs text-destructive">{exportError}</p>
        )}
        {(["csv", "json"] as const).map((format) => (
          <Button
            key={format}
            type="button"
            variant="outline"
            onClick={() => void handleExport(format)}
            disabled={exporting}
            className="w-full gap-1.5"
          >
            <Download className="h-4 w-4" />
            {exporting ? t.workout.exporting : format === "csv" ? t.workout.exportCsv : t.workout.exportJson}
          </Button>
        ))}
      </div>
    </div>
  );
}
