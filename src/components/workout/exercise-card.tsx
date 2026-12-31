"use client";

import { useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import {
  Plus,
  Shuffle,
  ChevronDown,
  ChevronUp,
  Trash2,
  EllipsisVertical,
  StickyNote,
  Check,
  ChartNoAxesCombined,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SetRow } from "./set-row";
import type { LoggedExercise, LoggedSet } from "@/lib/db/types";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";

interface ExerciseCardProps {
  exercise: LoggedExercise;
  index: number;
  exerciseName: string;
  muscleGroup: string;
  previousSets: ({ weight: number; reps: number } | null)[];
  isActive?: boolean;
  onAddSet: () => void;
  onRemoveSet: (index: number) => void;
  onUpdateSet: (
    index: number,
    data: Partial<LoggedSet>,
    options?: { propagateWeight?: boolean }
  ) => void;
  onCompleteSet: (index: number) => void;
  onRemove: () => void;
  onSwapRequest: () => void;
  onHistoryRequest: () => void;
  onUpdateExercise: (
    data: Partial<Pick<LoggedExercise, "notes" | "excludeFromStats">>
  ) => void;
}

export function ExerciseCard({
  exercise,
  index,
  exerciseName,
  muscleGroup,
  previousSets,
  isActive,
  onAddSet,
  onRemoveSet,
  onUpdateSet,
  onCompleteSet,
  onRemove,
  onSwapRequest,
  onHistoryRequest,
  onUpdateExercise,
}: ExerciseCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const t = useT();
  const { muscleGroupLabel } = useFormat();
  const noteText = exercise.notes?.trim() ?? "";
  const excluded = Boolean(exercise.excludeFromStats);

  const saveNote = () => {
    const trimmed = (noteDraft ?? "").trim();
    onUpdateExercise({ notes: trimmed ? trimmed : undefined });
    setNoteDraft(null);
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border bg-card">
        {isActive && (
          <div className="pointer-events-none absolute inset-y-4 left-0 z-10 w-0.5 rounded-full bg-primary" />
        )}
        <m.div
          drag="x"
          dragConstraints={{ left: -72, right: 0 }}
          dragElastic={0.1}
          dragSnapToOrigin
          onDragEnd={(_, info) => {
            if (info.offset.x < -50) onRemove();
          }}
          className="relative w-full touch-pan-y"
        >
          <div className="w-full space-y-2 p-2.5">
            <div className="flex items-center justify-between gap-1">
              <div className="flex min-w-0 flex-1 items-start gap-1">
                <span className="w-8 shrink-0 text-center text-sm font-medium tabular-nums text-muted-foreground">
                  {index}.
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                    <button
                      type="button"
                      onClick={onHistoryRequest}
                      className="min-w-[45%] flex-1 text-left text-sm font-medium underline decoration-dashed underline-offset-4 transition-colors [overflow-wrap:anywhere] hover:text-brand"
                    >
                      {exerciseName}
                    </button>
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      {muscleGroupLabel(muscleGroup)}
                    </Badge>
                    {excluded && (
                      <Badge variant="outline" className="text-[10px] shrink-0 text-muted-foreground">
                        {t.workout.excludedFromStatsShort}
                      </Badge>
                    )}
                  </div>
                  {noteText ? (
                    <p className="mt-1 whitespace-pre-wrap text-xs [overflow-wrap:anywhere] text-muted-foreground">
                      {noteText}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={t.workout.exerciseMenu}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted transition-colors"
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    <EllipsisVertical className="h-4 w-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-52 w-auto">
                    <DropdownMenuItem
                      onClick={() => {
                        // Let the menu release focus before opening the dialog.
                        window.setTimeout(() => setNoteDraft(exercise.notes ?? ""), 0);
                      }}
                    >
                      <StickyNote />
                      {noteText ? t.workout.editNote : t.workout.addNote}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onUpdateExercise({ excludeFromStats: !excluded })}
                    >
                      {excluded ? <Check /> : <ChartNoAxesCombined />}
                      {t.workout.excludeFromStats}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onSwapRequest}>
                      <Shuffle />
                      {t.workout.swapExercise}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <button
                  type="button"
                  aria-expanded={!collapsed}
                  aria-label={collapsed ? t.workout.expandExercise : t.workout.collapseExercise}
                  onClick={() => setCollapsed(!collapsed)}
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted transition-colors"
                >
                  {collapsed ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {!collapsed && (
              <div>
                <div className="set-columns pt-1.5 pb-0.5 text-center text-sm font-medium text-muted-foreground">
                  <span>{t.workout.set}</span>
                  <span>{t.workout.previous}</span>
                  <span aria-hidden />
                  <span>{t.workout.kg}</span>
                  <span aria-hidden />
                  <span>{t.workout.reps}</span>
                </div>
                <AnimatePresence mode="popLayout">
                  {exercise.sets.map((set, idx) => (
                    <m.div
                      key={set.id}
                      layout
                      initial={{ opacity: 0, x: -20, height: 0 }}
                      animate={{ opacity: 1, x: 0, height: "auto" }}
                      exit={{ opacity: 0, x: -100, height: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <SetRow
                        set={set}
                        setNumber={idx + 1}
                        exerciseName={exerciseName}
                        previousSet={previousSets[idx] || null}
                        onUpdate={(data, options) => onUpdateSet(idx, data, options)}
                        onRemove={() => onRemoveSet(idx)}
                        onComplete={() => onCompleteSet(idx)}
                      />
                    </m.div>
                  ))}
                </AnimatePresence>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full gap-1 text-xs h-9 rounded-xl border border-border hover:bg-accent/50 text-foreground"
                  onClick={onAddSet}
                >
                  <Plus className="h-3.5 w-3.5" /> {t.workout.addSet}
                </Button>
              </div>
            )}
          </div>

          <div aria-hidden className="absolute inset-y-0 left-[calc(100%+1px)] flex w-[72px] items-center justify-center bg-red-700">
            <Trash2 className="h-5 w-5 text-white" />
          </div>
        </m.div>
      </div>

      <Dialog open={noteDraft !== null} onOpenChange={(open) => { if (!open) setNoteDraft(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.workout.exerciseNote}</DialogTitle>
            <DialogDescription>{exerciseName}</DialogDescription>
          </DialogHeader>
          <Textarea
            value={noteDraft ?? ""}
            onChange={(event) => setNoteDraft(event.target.value)}
            placeholder={t.workout.exerciseNotePlaceholder}
            rows={4}
            aria-label={t.workout.exerciseNote}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDraft(null)}>
              {t.workout.cancel}
            </Button>
            <Button onClick={saveNote}>{t.workout.saveNote}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
