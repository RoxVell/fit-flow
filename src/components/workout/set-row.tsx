"use client";

import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { Check, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LoggedSet } from "@/lib/db/types";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import {
  formatDecimalForInput,
  isPartialDecimalInput,
  parseLocalizedDecimal,
} from "@/lib/utils/decimal-input";
import { decideSetPrefill, shouldClearOnFocus } from "@/lib/workout/set-prefill";

interface SetUpdateOptions {
  propagateWeight?: boolean;
}

interface SetRowProps {
  set: LoggedSet;
  setNumber: number;
  exerciseName: string;
  previousSet?: { weight: number; reps: number } | null;
  onUpdate: (data: Partial<LoggedSet>, options?: SetUpdateOptions) => void;
  onRemove: () => void;
  onComplete: () => void;
}

export function SetRow({ set, setNumber, exerciseName, previousSet, onUpdate, onRemove, onComplete }: SetRowProps) {
  const t = useT();
  const { formatNumber } = useFormat();

  const hasPrefilled = useRef(false);
  const [weightDraft, setWeightDraft] = useState<string | null>(null);
  const weightText = weightDraft ?? formatDecimalForInput(set.weight);

  useEffect(() => {
    const decision = decideSetPrefill({
      completed: set.completed,
      weight: set.weight,
      reps: set.reps,
      previousSet,
      settled: hasPrefilled.current,
    });
    hasPrefilled.current = decision.settled;
    if (decision.apply) {
      onUpdate({ weight: decision.apply.weight, reps: decision.apply.reps });
    }
  }, [previousSet, onUpdate, set.completed, set.reps, set.weight]);

  const hasRequired = set.weight > 0 && set.reps > 0;
  const canToggleComplete = set.completed || hasRequired;

  return (
    <div className="relative overflow-hidden">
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
        <div className="set-columns w-full border-t border-border/70 py-1 text-sm tabular-nums">
          <span className="text-center font-medium text-muted-foreground">
            {setNumber}
          </span>

          {previousSet ? (
            <span className="text-center text-muted-foreground [overflow-wrap:anywhere]">
              {formatNumber(previousSet.weight)}×{previousSet.reps}
            </span>
          ) : (
            <span className="text-center text-muted-foreground">{t.common.emDash}</span>
          )}

          <div aria-hidden />

          <Input
            type="text"
            inputMode="decimal"
            aria-label={t.workout.setWeightLabel(exerciseName, setNumber)}
            value={weightText}
            onFocus={() => {
              if (set.completed) {
                setWeightDraft(formatDecimalForInput(set.weight));
                return;
              }
              // History may still be loading. Clearing a zero here queues a
              // weight of 0 that lands after the previous-set copy.
              if (!shouldClearOnFocus(set.completed, set.weight)) return;
              hasPrefilled.current = true;
              setWeightDraft("");
              onUpdate({ weight: 0 });
            }}
            onBlur={() => {
              // No local draft means the user never edited this field.
              // Committing would write 0 over a prefill that arrived while focused.
              if (weightDraft === null) return;
              const parsed = parseLocalizedDecimal(weightText);
              onUpdate(
                { weight: parsed },
                { propagateWeight: true }
              );
              setWeightDraft(null);
            }}
            onChange={(e) => {
              const value = e.target.value;
              if (!isPartialDecimalInput(value)) return;
              hasPrefilled.current = true;
              setWeightDraft(value);
              if (value !== "" && !value.endsWith(",") && !value.endsWith(".")) {
                onUpdate({ weight: parseLocalizedDecimal(value) });
              }
            }}
            className="h-8 px-0.5 text-center text-[16px] tabular-nums"
            placeholder="0"
          />

          <span className="text-center text-xs text-muted-foreground">×</span>

          <Input
            type="number"
            inputMode="numeric"
            min="0"
            aria-label={t.workout.setRepsLabel(exerciseName, setNumber)}
            value={set.reps || ""}
            onFocus={() => {
              if (!shouldClearOnFocus(set.completed, set.reps)) return;
              hasPrefilled.current = true;
              onUpdate({ reps: 0 });
            }}
            onChange={(e) => {
              hasPrefilled.current = true;
              onUpdate({ reps: Math.max(0, parseInt(e.target.value, 10) || 0) });
            }}
            className="h-8 px-0.5 text-center text-[16px] tabular-nums"
            placeholder="0"
          />

          <button
            type="button"
            onClick={() => canToggleComplete && onComplete()}
            disabled={!canToggleComplete}
            aria-label={t.workout.completeSet(exerciseName, setNumber)}
            aria-pressed={set.completed}
            className="grid size-10 place-items-center justify-self-end rounded-full disabled:opacity-60"
          >
            <span className={cn(
              "grid size-7 place-items-center rounded-full border transition-colors",
              set.completed ? "border-success/70 bg-success-soft text-success" : "border-muted-foreground"
            )}>
              {set.completed && <Check className="size-3.5" strokeWidth={3} />}
            </span>
          </button>
        </div>

        <div aria-hidden className="absolute inset-y-0 left-[calc(100%+1px)] flex w-[72px] items-center justify-center bg-red-700">
          <Trash2 className="h-5 w-5 text-white" />
        </div>
      </m.div>
    </div>
  );
}
