"use client";

import { useRef } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { m, useReducedMotion } from "framer-motion";
import { Award, CircleCheck, Dumbbell, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PersonalRecord, WorkoutLog } from "@/lib/db/types";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { useExerciseLookup } from "@/lib/hooks/use-exercise-lookup";
import { getPrTypeLabels } from "@/lib/workout/pr-labels";
import { volume } from "@/lib/training-metrics";
import { formatDuration } from "@/lib/utils/calculations";
import { PrImprovement } from "./pr-improvement";

interface TriumphScreenProps {
  records: PersonalRecord[];
  previousRecords: PersonalRecord[];
  log: WorkoutLog;
  onClose: () => void;
}

export function TriumphScreen({ records, previousRecords, log, onClose }: TriumphScreenProps) {
  const t = useT();
  const { getName } = useExerciseLookup();
  const { formatNumber, locale } = useFormat();
  const reduceMotion = useReducedMotion();
  const closedRef = useRef(false);

  const labels = getPrTypeLabels(t);
  const groups = new Map<string, PersonalRecord[]>();
  for (const pr of records) {
    const group = groups.get(pr.exerciseId) ?? [];
    group.push(pr);
    groups.set(pr.exerciseId, group);
  }
  const hasRecords = records.length > 0;
  const allSets = log.exercises.flatMap((exercise) => exercise.sets);
  const completedSets = allSets.filter((set) => set.completed);
  const stats = [
    { icon: Timer, label: t.dashboard.time, value: formatDuration((log.durationSeconds ?? 0) / 60, locale) },
    { icon: CircleCheck, label: t.programs.sets, value: t.workout.setRatio(completedSets.length, allSets.length) },
    { icon: Dumbbell, label: t.dashboard.volume, value: `${formatNumber(volume(completedSets))} ${t.dashboard.kg}` },
  ];
  const date = new Date(log.endedAt ?? log.startedAt).toLocaleDateString(locale, {
    day: "numeric", month: "long", year: "numeric",
  });

  function handleClose() {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  }

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) handleClose(); }}>
      <Dialog.Portal>
        <Dialog.Popup className="fixed inset-0 z-[100] flex h-[var(--app-height,100dvh)] flex-col bg-linear-to-b from-[#fae4d7] via-[#fffaf8] to-white outline-none dark:from-[#362017] dark:via-[#100d0b] dark:to-[#080707]">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
            <div className="mx-auto w-full max-w-lg px-6 pt-[calc(env(safe-area-inset-top)+1.75rem)] pb-5 max-[380px]:px-4">
              <m.div
                initial={reduceMotion ? false : { scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 190, damping: 16 }}
                className="mx-auto grid h-[min(21dvh,175px)] place-items-center"
                aria-hidden
              >
                {hasRecords ? <span className="trophy-art size-full" /> : (
                  <span className="grid aspect-square h-3/4 place-items-center rounded-full bg-brand-soft text-brand">
                    <CircleCheck className="size-2/3" strokeWidth={1.75} />
                  </span>
                )}
              </m.div>
              <Dialog.Title className="mt-4 text-center text-[clamp(22px,6.5vw,28px)] leading-tight font-bold tracking-tight">
                {hasRecords ? t.workout.triumphTitle : t.workout.saved}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-center text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {log.sessionName && <>{log.sessionName} · </>}{date}
              </Dialog.Description>
              <dl className="panel mt-5 grid grid-cols-3 divide-x py-4 text-center">
                {stats.map(({ icon: Icon, label, value }) => (
                  <div className="min-w-0 px-1" key={label}>
                    <dt className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <Icon className="size-4 text-brand" />{label}
                    </dt>
                    <dd className="mt-1 text-[clamp(16px,5vw,21px)] font-bold tracking-tight [overflow-wrap:anywhere]">{value}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-6 mb-3 flex items-center gap-2 text-lg font-semibold">
                {hasRecords && <Award className="size-6 text-brand" />}
                {hasRecords ? t.workout.recordsCount(records.length) : t.workout.finishedSets}
              </h3>
              <div className="space-y-3">
                {hasRecords ? Array.from(groups, ([id, group]) => (
                  <section key={id} className="panel px-4 shadow-sm">
                    <h4 className="py-4 text-base font-semibold [overflow-wrap:anywhere]">
                      {getName(id, group[0].exerciseName)}
                    </h4>
                    {group.map((pr) => (
                      <div className="border-t py-3" key={pr.id}>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium">{labels[pr.type]}</span>
                          <span className="shrink-0 text-xl font-bold tabular-nums">
                            {formatNumber(pr.value)} {t.dashboard.kg}
                          </span>
                        </div>
                        <PrImprovement record={pr} history={previousRecords} />
                      </div>
                    ))}
                  </section>
                )) : log.exercises.map((exercise) => {
                  const done = exercise.sets.filter((set) => set.completed);
                  if (!done.length) return null;
                  return (
                    <section key={exercise.id} className="panel p-4">
                      <h4 className="font-semibold [overflow-wrap:anywhere]">
                        {getName(exercise.exerciseId, exercise.exercise?.name ?? t.workout.unknownExercise)}
                      </h4>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t.workout.setsCount(done.length)} · {formatNumber(volume(done))} {t.dashboard.kg}
                      </p>
                    </section>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="shrink-0 border-t bg-background pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            <div className="mx-auto max-w-lg px-6">
              <Button onClick={handleClose} className="h-12 w-full rounded-2xl text-base font-semibold shadow-md">
                {t.workout.triumphDone}
              </Button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
