"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SwipeDeleteRow } from "@/components/shared/swipe-delete-row";
import { generateId } from "@/lib/utils/id";
import { useExerciseLookup } from "@/lib/hooks/use-exercise-lookup";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { ExercisePickerDialog } from "@/components/exercises/exercise-picker-dialog";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Minus,
  Trash2,
  ChevronRight,
  List,
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { RestDurationStepper } from "@/components/programs/rest-duration-stepper";
import { resolveRestDuration } from "@/lib/workout/rest-duration";
import type { ProgramInput } from "@/lib/repositories/programs";
import type { WorkoutProgram } from "@/lib/db/types";
import { FormHeader } from "@/components/shared/form-header";

type ExerciseEntry = Omit<ProgramInput["sessions"][number]["exercises"][number], "sortOrder">;

interface SessionEntry {
  id: string;
  name: string;
  dayOfWeek: number;
  exercises: ExerciseEntry[];
}

interface ProgramFormProps {
  onSave: (data: ProgramInput) => Promise<void>;
  onBack: () => void;
  initialData?: WorkoutProgram;
}

export function ProgramForm({ onSave, onBack, initialData }: ProgramFormProps) {
  const t = useT();
  const { dayOptions } = useFormat();
  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [restDurationSeconds, setRestDurationSeconds] = useState(
    resolveRestDuration(initialData?.restDurationSeconds)
  );
  const [sessions, setSessions] = useState<SessionEntry[]>(
    initialData?.sessions ?? []
  );
  const [editor, setEditor] = useState<{ session: SessionEntry; isNew: boolean } | null>(null);
  const [toDelete, setToDelete] = useState<SessionEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const isEditMode = !!initialData;
  const unsaved = name !== (initialData?.name ?? "") ||
    description !== (initialData?.description ?? "") ||
    restDurationSeconds !== resolveRestDuration(initialData?.restDurationSeconds) ||
    sessions.length !== (initialData?.sessions.length ?? 0) ||
    sessions.some((session, i) => {
      const original = initialData?.sessions[i];
      return !original || session.id !== original.id || session.name !== original.name ||
        session.dayOfWeek !== original.dayOfWeek ||
        session.exercises.length !== original.exercises.length ||
        session.exercises.some((exercise, j) => {
          const previous = original.exercises[j];
          return exercise.exerciseId !== previous.exerciseId ||
            exercise.targetSets !== previous.targetSets || exercise.targetReps !== previous.targetReps;
        });
    });

  const canSave = name.trim() && sessions.length > 0 && sessions.every((s) => s.name.trim() && s.exercises.length > 0);

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        daysPerWeek: sessions.length,
        restDurationSeconds,
        sessions: sessions.map((s, i) => ({
          id: s.id,
          name: s.name.trim(),
          dayOfWeek: s.dayOfWeek,
          sortOrder: i,
          exercises: s.exercises.map((e, j) => ({
            ...e,
            sortOrder: j,
          })),
        })),
      });
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const addSession = () => {
    const usedDays = new Set(sessions.map((s) => s.dayOfWeek));
    const nextDay = dayOptions.find((d) => !usedDays.has(d.value));
    setEditor({
      isNew: true,
      session: {
        id: generateId(),
        name: t.programs.sessionDefaultName(sessions.length + 1),
        dayOfWeek: nextDay?.value ?? 0,
        exercises: [],
      },
    });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <FormHeader
        iconsOnly
        title={isEditMode ? t.programs.editProgram : t.programs.newProgram}
        saveLabel={saving ? t.workout.saving : isEditMode ? t.programs.update : t.programs.save}
        disabled={!canSave || saving}
        onSave={handleSave}
        onBack={onBack}
      />

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-lg space-y-8 px-4 py-6">
          {saveFailed && <p role="alert" className="text-sm text-destructive">{t.programs.saveFailed}</p>}
          {/* Info section */}
          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1 px-1 text-xs">
              <h2 className="font-semibold uppercase tracking-wide text-muted-foreground">{t.programs.programInfo}</h2>
              {unsaved && <span className="font-medium text-brand">{t.programs.unsaved}</span>}
            </div>
            <div className="panel overflow-hidden">
              <div className="space-y-0 divide-y divide-border">
                <div className="px-4 py-3.5">
                  <label htmlFor="program-name" className="mb-1.5 block text-xs font-medium text-muted-foreground">{t.programs.name}</label>
                  <Input
                    id="program-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.programs.namePlaceholder}
                    className="border-0 bg-muted/50 px-3 py-2 text-sm"
                  />
                </div>
                <div className="px-4 py-3.5">
                  <label htmlFor="program-description" className="mb-1.5 block text-xs font-medium text-muted-foreground">{t.programs.description}</label>
                  <Textarea
                    id="program-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t.programs.descriptionPlaceholder}
                    rows={2}
                    className="border-0 bg-muted/50 px-3 py-2 text-sm resize-none"
                  />
                </div>
                <RestDurationStepper
                  label={t.programs.restDuration}
                  value={restDurationSeconds}
                  onChange={setRestDurationSeconds}
                />
              </div>
            </div>
          </section>

          {/* Sessions section */}
          <section>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t.programs.sessionsHeader(sessions.length)}
              </span>
              {sessions.length > 0 && (
                <button type="button" onClick={addSession} className="flex min-h-8 items-center gap-1 text-xs font-medium text-brand">
                  <Plus className="size-3.5" />{t.programs.addSession}
                </button>
              )}
            </div>

            {sessions.length === 0 ? (
              <EmptyList
                message={t.programs.noSessionsYet}
                action={t.programs.createFirstSession}
                onAdd={addSession}
              />
            ) : (
              <div className="panel divide-y overflow-hidden">
                {sessions.map((session) => (
                  <SwipeDeleteRow
                    key={session.id}
                    deleteLabel={`${t.programs.deleteSession}: ${session.name}`}
                    onDelete={() => setToDelete(session)}
                  >
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-accent/50"
                      onClick={() => setEditor({ session, isNew: false })}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                        <List className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-medium [overflow-wrap:anywhere]">{session.name}</span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                            {dayOptions.find((d) => d.value === session.dayOfWeek)?.label}
                          </span>
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {t.programs.sessionExercises(session.exercises.length)}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  </SwipeDeleteRow>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <Dialog open={!!editor} onOpenChange={(open) => { if (!open) setEditor(null); }}>
        <DialogContent className="max-h-[85dvh] gap-0 overflow-hidden p-0">
          {editor && (
            <SessionEditorContent
              session={editor.session}
              isNew={editor.isNew}
              onUpdate={(data) => setEditor({ ...editor, session: { ...editor.session, ...data } })}
              onDone={() => {
                setSessions(editor.isNew
                  ? [...sessions, editor.session]
                  : sessions.map((s) => s.id === editor.session.id ? editor.session : s));
                setEditor(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!toDelete}
        title={t.programs.deleteSessionTitle(toDelete?.name ?? "")}
        description={t.programs.deleteSessionDescription(toDelete?.exercises.length ?? 0)}
        confirmLabel={t.programs.delete}
        cancelLabel={t.programs.cancel}
        destructive
        onOpenChange={(open) => { if (!open) setToDelete(null); }}
        onConfirm={() => {
          setSessions(sessions.filter((session) => session.id !== toDelete?.id));
          setToDelete(null);
        }}
      />
    </div>
  );
}

function EmptyList({ message, action, onAdd, nested = false }: {
  message: string;
  action: string;
  onAdd: () => void;
  nested?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 border py-4", nested ? "rounded-xl bg-muted/20" : "rounded-2xl bg-card")}>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button variant="ghost" size="sm" className="h-8 bg-brand-soft text-xs text-brand hover:bg-brand-soft" onClick={onAdd}>
        <Plus />{action}
      </Button>
    </div>
  );
}

function SessionEditorContent({
  session,
  isNew,
  onUpdate,
  onDone,
}: {
  session: SessionEntry;
  isNew: boolean;
  onUpdate: (data: Partial<SessionEntry>) => void;
  onDone: () => void;
}) {
  const t = useT();
  const { dayOptions } = useFormat();
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const { getName } = useExerciseLookup();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = session.exercises.findIndex((ex) => (ex.id ?? ex.exerciseId) === active.id);
    const newIndex = session.exercises.findIndex((ex) => (ex.id ?? ex.exerciseId) === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      onUpdate({ exercises: arrayMove(session.exercises, oldIndex, newIndex) });
    }
  };

  return (
    <div className="flex flex-col max-h-[85dvh] overflow-hidden">
      <DialogHeader className="pl-4 pr-11 pt-4 pb-0 shrink-0">
        <DialogTitle>{isNew ? t.programs.newSession : t.programs.editSession}</DialogTitle>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="space-y-5">
          <div>
            <label htmlFor="session-name" className="text-xs font-medium text-muted-foreground mb-2 block">{t.programs.sessionName}</label>
            <Input
              id="session-name"
              value={session.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              placeholder={t.programs.sessionName}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">{t.programs.dayOfWeek}</label>
            <div className="flex gap-1.5">
              {dayOptions.map((d) => (
                <button
                  key={d.value}
                  aria-pressed={session.dayOfWeek === d.value}
                  type="button"
                  onClick={() => onUpdate({ dayOfWeek: d.value })}
                  className={cn(
                    "flex-1 rounded-lg py-2 text-xs font-medium transition-colors",
                    session.dayOfWeek === d.value
                      ? "bg-action text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Exercises */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t.programs.exercisesHeader(session.exercises.length)}
              </span>
              {session.exercises.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowExercisePicker(true)}
                  className="flex min-h-8 items-center gap-1 text-xs font-medium text-brand"
                >
                  <Plus className="size-3.5" />{t.workout.add}
                </button>
              )}
            </div>

            {session.exercises.length === 0 ? (
              <EmptyList
                nested
                message={t.programs.noExercisesYet}
                action={t.programs.addExercise}
                onAdd={() => setShowExercisePicker(true)}
              />
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={session.exercises.map((ex) => ex.id ?? ex.exerciseId)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {session.exercises.map((ex, i) => (
                      <SortableExerciseRow
                        key={ex.id ?? ex.exerciseId}
                        id={ex.id ?? ex.exerciseId}
                        exerciseName={getName(ex.exerciseId, ex.exercise?.name ?? t.programs.unknownExercise)}
                        targetSets={ex.targetSets}
                        targetReps={ex.targetReps}
                        onUpdate={(data) => {
                          const updated = [...session.exercises];
                          updated[i] = { ...updated[i], ...data };
                          onUpdate({ exercises: updated });
                        }}
                        onRemove={() => {
                          onUpdate({ exercises: session.exercises.filter((_, j) => j !== i) });
                        }}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t px-4 py-1.5">
        <Button
          className="h-11 w-full rounded-xl disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
          disabled={!session.name.trim() || session.exercises.length === 0}
          onClick={onDone}
        >
          {t.workout.triumphDone}
        </Button>
      </div>

      <ExercisePickerDialog
        open={showExercisePicker}
        onOpenChange={setShowExercisePicker}
        title={t.programs.addExercise}
        excludeIds={new Set(session.exercises.map((e) => e.exerciseId))}
        emptyMessage={t.programs.noMatchingExercises}
        emptyMessageAllExcluded={t.programs.allExercisesAdded}
        showAddAction
        onSelect={(exerciseId) => {
          onUpdate({
            exercises: [
              ...session.exercises,
              { exerciseId, targetSets: 3, targetReps: "" },
            ],
          });
        }}
      />
    </div>
  );
}

function SortableExerciseRow({
  id,
  exerciseName,
  targetSets,
  targetReps,
  onUpdate,
  onRemove,
}: {
  id: string;
  exerciseName: string;
  targetSets: number;
  targetReps: string;
  onUpdate: (data: Partial<ExerciseEntry>) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="grid grid-cols-[auto_1fr_auto] items-center gap-x-1 gap-y-1.5 rounded-2xl border bg-card px-2 py-2.5"
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`${t.programs.move}: ${exerciseName}`}
        className="grid size-7 cursor-grab touch-none place-items-center rounded text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <p className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">{exerciseName}</p>
      <button
        type="button"
        aria-label={`${t.programs.delete}: ${exerciseName}`}
        onClick={onRemove}
        className="grid size-8 place-items-center rounded-full text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-3.5" />
      </button>
      <div className="col-span-2 col-start-2 grid grid-cols-2 gap-2 max-[415px]:col-span-3 max-[415px]:col-start-1 max-[375px]:grid-cols-1">
        <div className="flex items-center justify-between rounded-lg bg-muted pl-2 text-xs">
          <span className="mr-auto text-muted-foreground">{t.programs.sets}</span>
          <button
            type="button"
            aria-label={t.programs.decreaseSets}
            disabled={targetSets <= 1}
            onClick={() => onUpdate({ targetSets: targetSets - 1 })}
            className="grid size-8 place-items-center text-brand disabled:text-muted-foreground/50"
          >
            <Minus className="size-4" />
          </button>
          <span className="min-w-4 text-center text-sm font-semibold tabular-nums">{targetSets}</span>
          <button
            type="button"
            aria-label={t.programs.increaseSets}
            onClick={() => onUpdate({ targetSets: targetSets + 1 })}
            className="grid size-8 place-items-center text-brand"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <label className="flex items-center justify-between gap-1 rounded-lg bg-muted px-2">
          <span className="text-xs text-muted-foreground">{t.programs.reps}</span>
          <Input
            value={targetReps}
            onChange={(e) => onUpdate({ targetReps: e.target.value })}
            className="h-8 w-14 border-0 bg-transparent px-0 py-0 text-center text-sm font-semibold tabular-nums dark:bg-transparent"
            placeholder={t.programs.repsPlaceholder}
          />
        </label>
      </div>
    </div>
  );
}
