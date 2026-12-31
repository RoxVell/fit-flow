"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import {
  Plus,
  Timer,
  CheckCircle2,
  Play,
  Pause,
  StopCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActiveWorkout } from "@/lib/hooks/use-active-workout";
import { useExerciseLookup } from "@/lib/hooks/use-exercise-lookup";
import { useFormat } from "@/lib/i18n/use-format";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/use-t";
import { ExerciseCard } from "@/components/workout/exercise-card";
import { ExercisePickerDialog } from "@/components/exercises/exercise-picker-dialog";
import { RestTimer } from "@/components/workout/rest-timer";
import { TriumphScreen } from "@/components/workout/triumph-screen";
import { ExerciseHistorySheet } from "@/components/workout/exercise-history-sheet";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatElapsedClock } from "@/lib/utils/calculations";
import { replaceExerciseInProgram } from "@/lib/repositories/programs";

function CenteredMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-center h-full p-4">
      <p className="text-muted-foreground">{children}</p>
    </div>
  );
}

function ActiveWorkoutContent() {
  const sessionId = useSearchParams().get("session") ?? undefined;
  const t = useT();
  const { getName } = useExerciseLookup();
  const {
    exerciseMap,
    previousSetsMap,
    activeExerciseId,
    activeWorkoutId,
    exercises,
    minutes,
    seconds,
    isPaused,
    togglePause,
    completedSetsCount,
    totalSetsCount,
    totalVolume,
    handleFinish,
    confirmFinish,
    showConfirmFinish,
    setShowConfirmFinish,
    abandonWorkout,
    finishedLog,
    isAbandoning,
    newRecords,
    previousRecords,
    programId,
    handleCloseTriumph,
    toggleSetCompleted,
    addExercise,
    removeExercise,
    addSet,
    removeSet,
    updateSet,
    swapExercise,
    updateExercise,
  } = useActiveWorkout(sessionId);

  const [showAddExercise, setShowAddExercise] = useState(false);
  const [swapTargetLoggedExerciseId, setSwapTargetLoggedExerciseId] = useState<
    string | null
  >(null);
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);
  const [programReplacement, setProgramReplacement] = useState<{
    programId: string;
    fromId: string;
    toId: string;
  } | null>(null);
  const [replacementPending, setReplacementPending] = useState(false);
  const [replacementError, setReplacementError] = useState(false);
  const [historyExercise, setHistoryExercise] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const swapTargetExerciseId = useMemo(() => {
    if (!swapTargetLoggedExerciseId) return null;
    return (
      exercises.find((ex) => ex.id === swapTargetLoggedExerciseId)?.exerciseId ??
      null
    );
  }, [exercises, swapTargetLoggedExerciseId]);

  if (isAbandoning) {
    return <CenteredMessage>{t.workout.starting}</CenteredMessage>;
  }

  if (finishedLog) {
    return (
      <AnimatePresence>
        <TriumphScreen
          records={newRecords}
          previousRecords={previousRecords}
          log={finishedLog}
          onClose={handleCloseTriumph}
        />
      </AnimatePresence>
    );
  }

  if (!activeWorkoutId) {
    return <CenteredMessage>{t.workout.starting}</CenteredMessage>;
  }

  const excludedExerciseIds = new Set(exercises.map((ex) => ex.exerciseId));

  const handleSwapDialogOpenChange = (open: boolean) => {
    if (!open) setSwapTargetLoggedExerciseId(null);
  };

  return (
    <>
      <WorkoutToolbar
        minutes={minutes} seconds={seconds} isPaused={isPaused}
        togglePause={togglePause} completedSetsCount={completedSetsCount}
        totalSetsCount={totalSetsCount} totalVolume={totalVolume}
        handleFinish={handleFinish}
      />

      <div className="px-4 pt-3 pb-5">
        {replacementError && !programReplacement && (
          <p role="alert" className="mb-3 text-sm text-destructive">{t.workout.replacementFailed}</p>
        )}
        <AnimatePresence>
          {exercises.map((ex, index) => {
            const exercise = exerciseMap.get(ex.exerciseId) ?? ex.exercise;
            const exerciseName =
              exercise?.name || getName(ex.exerciseId, t.workout.unknownExercise);
            return (
              <m.div
                key={ex.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="mb-3 overflow-hidden"
              >
                <ExerciseCard
                  exercise={ex}
                  index={index + 1}
                  exerciseName={exerciseName}
                  muscleGroup={exercise?.muscleGroup || "chest"}
                  previousSets={previousSetsMap.get(ex.id) || []}
                  isActive={ex.id === activeExerciseId}
                  onAddSet={() => addSet(ex.id)}
                  onRemoveSet={(idx) => removeSet(ex.id, idx)}
                  onUpdateSet={(idx, data, options) => updateSet(ex.id, idx, data, options)}
                  onCompleteSet={(idx) => toggleSetCompleted(ex.id, idx)}
                  onRemove={() => removeExercise(ex.id)}
                  onSwapRequest={() => setSwapTargetLoggedExerciseId(ex.id)}
                  onHistoryRequest={() =>
                    setHistoryExercise({ id: ex.exerciseId, name: exerciseName })
                  }
                  onUpdateExercise={(data) => updateExercise(ex.id, data)}
                />
              </m.div>
            );
          })}
        </AnimatePresence>

        <Button
          variant="outline"
          className="w-full gap-2 border-dashed"
          onClick={() => setShowAddExercise(true)}
        >
          <Plus className="h-4 w-4" />
          {t.workout.addExercise}
        </Button>

        {showAddExercise ? (
          <ExercisePickerDialog
            open={showAddExercise}
            onOpenChange={setShowAddExercise}
            title={t.workout.addExercise}
            excludeIds={excludedExerciseIds}
            onSelect={addExercise}
          />
        ) : null}

        {swapTargetLoggedExerciseId && swapTargetExerciseId ? (
          <ExercisePickerDialog
            open={swapTargetLoggedExerciseId != null}
            onOpenChange={handleSwapDialogOpenChange}
            title={t.workout.swapExercise}
            replacementSourceId={swapTargetExerciseId}
            excludeIds={new Set([swapTargetExerciseId])}
            onSelect={(newId) => {
              const fromId = swapTargetExerciseId;
              setReplacementError(false);
              void swapExercise(swapTargetLoggedExerciseId, newId).then(() => {
                if (programId) setProgramReplacement({ programId, fromId, toId: newId });
              }).catch(() => setReplacementError(true));
              setSwapTargetLoggedExerciseId(null);
            }}
          />
        ) : null}

        <ExerciseHistorySheet
          exerciseId={historyExercise?.id ?? null}
          exerciseName={historyExercise?.name ?? ""}
          open={historyExercise != null}
          onOpenChange={(open) => {
            if (!open) setHistoryExercise(null);
          }}
        />
      </div>

      <ProgramReplacementDialog
        getName={getName}
        programReplacement={programReplacement}
        replacementPending={replacementPending}
        replacementError={replacementError}
        onOpenChange={(open) => {
          if (!open && !replacementPending) {
            setProgramReplacement(null);
            setReplacementError(false);
          }
        }}
        onConfirm={(replacement) => {
          setReplacementPending(true);
          setReplacementError(false);
          void replaceExerciseInProgram(
            replacement.programId,
            replacement.fromId,
            replacement.toId
          ).then(() => setProgramReplacement(null))
            .catch(() => setReplacementError(true))
            .finally(() => setReplacementPending(false));
        }}
      />

      <AnimatePresence>
        <RestTimer />
      </AnimatePresence>

      <FinishWorkoutDialog
        open={showConfirmFinish}
        onOpenChange={setShowConfirmFinish}
        completedSetsCount={completedSetsCount}
        totalSetsCount={totalSetsCount}
        confirmFinish={confirmFinish}
        onDiscard={() => {
          setShowConfirmFinish(false);
          setShowAbandonConfirm(true);
        }}
      />

      {showAbandonConfirm && (
        <ConfirmDialog
          open={showAbandonConfirm}
          onOpenChange={setShowAbandonConfirm}
          title={t.workout.abandonTitle}
          description={t.workout.abandonDesc}
          confirmLabel={t.workout.abandon}
          cancelLabel={t.workout.cancel}
          destructive
          onConfirm={() => void abandonWorkout()}
        />
      )}
    </>
  );
}

type WorkoutToolbarProps = Pick<
  ReturnType<typeof useActiveWorkout>,
  | "minutes"
  | "seconds"
  | "isPaused"
  | "togglePause"
  | "completedSetsCount"
  | "totalSetsCount"
  | "totalVolume"
  | "handleFinish"
>;

function WorkoutToolbar({
  minutes,
  seconds,
  isPaused,
  togglePause,
  completedSetsCount,
  totalSetsCount,
  totalVolume,
  handleFinish,
}: WorkoutToolbarProps) {
  const t = useT();
  const { formatNumber } = useFormat();
  const Playback = isPaused ? Play : Pause;
  return (
    <header className="sticky top-0 z-40 flex min-h-13 items-center justify-between gap-1 border-b bg-card/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur max-[400px]:px-2">
      <button
        type="button"
        onClick={togglePause}
        aria-label={isPaused ? t.workout.resumeTimer : t.workout.pauseTimer}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg"
      >
        <Timer className="size-4 text-muted-foreground max-[400px]:hidden" />
        <span className="text-lg font-bold tabular-nums max-[380px]:text-base">
          {formatElapsedClock(minutes, seconds)}
        </span>
        <span className={cn("flex items-center gap-1 text-muted-foreground", isPaused && "rounded-full bg-brand-soft px-1.5 py-1 text-[11px] font-semibold text-brand")}>
          <Playback className="size-3.5" fill={isPaused ? "currentColor" : "none"} />
          {isPaused && t.workout.paused}
        </span>
      </button>
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-1.5 text-sm text-muted-foreground tabular-nums max-[414px]:text-xs">
        <span className="flex items-center gap-1 whitespace-nowrap">
          <CheckCircle2 className="size-3.5 text-success max-[380px]:hidden" />
          {completedSetsCount} / {totalSetsCount}
        </span>
        <span className="max-[414px]:hidden">·</span>
        <span className="whitespace-nowrap">{formatNumber(totalVolume)} {t.dashboard.kg}</span>
      </div>
      <Button size="sm" className="relative gap-1 after:absolute after:-inset-y-1.5 after:inset-x-0 max-[380px]:px-2 max-[380px]:text-xs" onClick={handleFinish}>
        <StopCircle className="size-4 max-[400px]:hidden" />
        {t.workout.finish}
      </Button>
    </header>
  );
}

function FinishWorkoutDialog({
  open,
  onOpenChange,
  completedSetsCount,
  totalSetsCount,
  confirmFinish,
  onDiscard,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  completedSetsCount: number;
  totalSetsCount: number;
  confirmFinish: () => void;
  onDiscard: () => void;
}) {
  const t = useT();
  if (!open) return null;
  const hasSets = completedSetsCount > 0;
  const resume = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{hasSets ? t.workout.incompleteSets : t.workout.noCompletedSets}</DialogTitle>
          <DialogDescription>
            {hasSets ? t.workout.incompleteSetsDesc(completedSetsCount, totalSetsCount) : t.workout.noCompletedSetsDesc}
          </DialogDescription>
        </DialogHeader>
        {hasSets && (
          <div className="h-1.5 rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${completedSetsCount / totalSetsCount * 100}%` }} />
          </div>
        )}
        <DialogFooter className="grid gap-2 sm:grid sm:justify-stretch">
          {hasSets && <Button className="h-10" onClick={confirmFinish}>{t.workout.finishAnyway}</Button>}
          <Button className="h-10" variant={hasSets ? "outline" : "default"} onClick={resume}>
            {t.workout.continueWorkout}
          </Button>
          <Button variant={hasSets ? "ghost" : "outline"} className={hasSets ? "text-destructive" : "h-10"} onClick={onDiscard}>
            {t.workout.discard}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProgramReplacementDialog({
  getName,
  programReplacement,
  replacementPending,
  replacementError,
  onOpenChange,
  onConfirm,
}: {
  getName: ReturnType<typeof useExerciseLookup>["getName"];
  programReplacement: {
    programId: string;
    fromId: string;
    toId: string;
  } | null;
  replacementPending: boolean;
  replacementError: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (replacement: {
    programId: string;
    fromId: string;
    toId: string;
  }) => void;
}) {
  const t = useT();
  if (!programReplacement) return null;
  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={t.workout.replaceInProgramTitle}
      description={t.workout.replaceInProgramDesc(
        getName(programReplacement.fromId, t.workout.unknownExercise),
        getName(programReplacement.toId, t.workout.unknownExercise)
      )}
      confirmLabel={t.workout.replaceInProgram}
      cancelLabel={t.workout.onlyThisWorkout}
      pending={replacementPending}
      onConfirm={() => onConfirm(programReplacement)}
    >
      {replacementError && (
        <p role="alert" className="text-sm text-destructive">
          {t.workout.replacementFailed}
        </p>
      )}
    </ConfirmDialog>
  );
}

function ActiveWorkoutLoading() {
  const t = useT();
  return <CenteredMessage>{t.common.loading}</CenteredMessage>;
}

// useSearchParams (instead of the searchParams prop) keeps the page static.
export default function ActiveWorkoutPage() {
  return (
    <Suspense fallback={<ActiveWorkoutLoading />}>
      <ActiveWorkoutContent />
    </Suspense>
  );
}
