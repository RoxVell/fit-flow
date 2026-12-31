"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { addDays, startOfWeek } from "date-fns";
import { useRouter } from "next/navigation";
import { Play, Dumbbell, ChevronDown, CalendarDays, HeartPulse } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useActiveProgram, useWorkoutDraft, useCompletedWorkoutLogs } from "@/lib/hooks/use-data";
import { useToday } from "@/lib/hooks/use-today";
import { activeWorkoutUrl, scheduledSession } from "@/lib/workout/schedule";
import { formatDateKey } from "@/lib/utils/date";
import { useExerciseLookup } from "@/lib/hooks/use-exercise-lookup";
import { useSearchParamTab } from "@/lib/hooks/use-search-param-tab";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { Skeleton } from "@/components/ui/skeleton";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/utils";
import { startWorkoutDraft } from "@/lib/workout/start-session-draft";
import { WorkoutHistory } from "@/components/workout/workout-history";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Tab = "plan" | "history";

function WorkoutPlanSkeleton() {
  return (
    <div className="app-page">
      <Skeleton className="h-8 w-32 rounded-lg" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function WorkoutPlanPageInner() {
  const router = useRouter();
  const t = useT();
  const [activeTab, setActiveTab] = useSearchParamTab<Tab>(
    ["plan", "history"],
    "plan"
  );
  const draft = useWorkoutDraft();

  useEffect(() => {
    if (draft === undefined) return;
    if (draft?.activeWorkoutId) router.replace(activeWorkoutUrl(draft.sessionId));
  }, [draft, router]);

  const tabs = [
    { value: "plan" as const, label: t.workout.tabPlan, icon: Play },
    { value: "history" as const, label: t.workout.tabHistory, icon: CalendarDays },
  ];

  if (draft === undefined) {
    return <WorkoutPlanSkeleton />;
  }

  return (
    <div className="app-page">
      <header className="flex items-center justify-between gap-2">
        <h1 className="page-title">{t.workout.title}</h1>
        <Link href="/workout/cardio" className="flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-brand hover:bg-brand-soft">
          <HeartPulse className="size-4" aria-hidden />{t.cardio.title}
        </Link>
      </header>

      <SegmentedTabs
        selectionMode="tabs"
        items={tabs}
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel={t.workout.title}
        truncate={false}
      />

      {activeTab === "plan" && <WorkoutPlanTab />}
      {activeTab === "history" && <WorkoutHistory />}
    </div>
  );
}

function WorkoutPlanTab() {
  const router = useRouter();
  const t = useT();
  const { dayLabels, dayOptions, locale, muscleGroupLabel } = useFormat();
  const program = useActiveProgram();
  const { getName } = useExerciseLookup();
  const today = useToday();
  const monday = startOfWeek(today, { weekStartsOn: 1 });
  const sunday = addDays(monday, 6);
  const sameMonth = monday.getMonth() === sunday.getMonth();
  const weekDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: sameMonth ? "long" : "short" });
  const weekLabel = sameMonth
    ? weekDate.formatRange(monday, sunday)
    : `${weekDate.format(monday)} – ${weekDate.format(sunday)}`;
  const logs = useCompletedWorkoutLogs(50);
  const completedDays = new Set(logs?.map((log) => formatDateKey(new Date(log.startedAt))));

  const [starting, setStarting] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const todaySession = program?.sessions.find((s) => s.dayOfWeek === today.getDay());
  const selectedSession = program?.sessions.find((s) => s.id === selectedId)
    ?? scheduledSession(program?.sessions ?? [], today.getDay());

  if (program === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!program?.sessions.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <Dumbbell className="h-12 w-12 text-muted-foreground" />
        <p className="text-sm text-muted-foreground text-center">
          {program ? t.programs.noSessionsYet : t.workout.noActiveProgram}
          <br />
          {t.workout.createInPrograms}
        </p>
        <Link href={program ? `/programs/create?edit=${encodeURIComponent(program.id)}` : "/programs/create"}
          className={buttonVariants({ className: "mt-1 h-11 w-full max-w-[300px] rounded-xl" })}>
          {program ? t.programs.editProgram : t.programs.createNew}
        </Link>
      </div>
    );
  }

  const exercises = selectedSession?.exercises ?? [];
  const totalSets = exercises.reduce((sum, item) => sum + item.targetSets, 0);
  const groups = [...new Set(exercises.flatMap(({ exercise }) =>
    exercise ? [muscleGroupLabel(exercise.muscleGroup)] : []
  ))].slice(0, 2);
  const subtitle = new Intl.ListFormat(locale).format(
    groups.map((group, i) => i > 0 && locale === "ru" ? group.toLowerCase() : group)
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[14px] text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground [overflow-wrap:anywhere]">{program.name}</h2>
        <span>{t.workout.daysPerWeek(program.daysPerWeek)}</span>
        <span className="ml-auto">{weekLabel}</span>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {dayOptions.map(({ value, label }, index) => {
          const date = addDays(monday, index);
          const session = program.sessions.find((item) => item.dayOfWeek === value);
          const selected = value === selectedSession?.dayOfWeek;
          const isToday = value === today.getDay();
          const completed = completedDays.has(formatDateKey(date));
          return (
            <button
              type="button"
              key={value}
              disabled={!session}
              aria-pressed={selected}
              aria-current={isToday ? "date" : undefined}
              onClick={() => session && setSelectedId(session.id)}
              className={cn(
                "flex min-h-[64px] flex-col items-center justify-center rounded-xl border bg-card text-xs",
                selected && "border-action bg-action text-primary-foreground",
                !selected && isToday && "border-brand",
                !session && "text-muted-foreground"
              )}
            >
              <span className={cn("capitalize", !selected && "text-muted-foreground")}>{label}</span>
              <span className="text-base font-semibold">{date.getDate()}</span>
              {isToday && <span className="sr-only">{t.workout.today}</span>}
              <span className={cn("mt-0.5 size-1.5 rounded-full", completed && (selected ? "bg-white" : "bg-success"))} />
            </button>
          );
        })}
      </div>
      {selectedSession && (
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="flex min-h-[66px] w-full items-center gap-2 rounded-2xl border border-primary/25 bg-brand-soft px-3 py-2 text-left"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-brand">
            <Dumbbell className="size-6 rotate-90" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg leading-tight font-bold [overflow-wrap:anywhere]">{selectedSession.name}</p>
            <p className="text-xs text-muted-foreground">{subtitle || dayLabels[selectedSession.dayOfWeek]}</p>
          </div>
          <span className="text-xs font-medium text-brand">{t.workout.exerciseCount(exercises.length)}</span>
          <ChevronDown className="size-5 shrink-0 text-brand" />
        </button>
      )}

      <section className="pt-1">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">{t.workout.exercises}</h2>
          <span className="text-xs text-muted-foreground">{t.workout.setsCount(totalSets)}</span>
        </div>
        <ol className="panel px-3">
          {exercises.map((se, i) => (
            <li key={se.id} className="flex items-center gap-2.5 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-xs font-medium text-muted-foreground">
                {i + 1}
              </span>
              <div className={cn("flex min-w-0 flex-1 items-center justify-between gap-2 py-3", i > 0 && "border-t")}>
                <span className="[overflow-wrap:anywhere]">
                  {se.exercise?.name || getName(se.exerciseId, t.workout.unknownExercise)}
                </span>
                <span className="max-w-[40%] shrink-0 text-right font-semibold text-brand [overflow-wrap:anywhere]">
                  {se.targetReps
                    ? `${se.targetSets} × ${se.targetReps.replace(/(\d)-(\d)/g, "$1–$2")}`
                    : t.workout.setsCount(se.targetSets)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Button
        className="mt-3 h-12 w-full gap-2 rounded-2xl text-base font-semibold shadow-md shadow-action/20"
        disabled={!selectedSession || starting}
        onClick={() => {
          if (!selectedSession || starting) return;
          setStarting(true);
          void startWorkoutDraft(selectedSession)
            .then((draft) => {
              router.push(activeWorkoutUrl(draft.sessionId));
            })
            .catch((err) => {
              console.warn("[startWorkout] failed", err);
            })
            .finally(() => {
              setStarting(false);
            });
        }}
      >
        <Play className="h-5 w-5" fill="currentColor" />
        {t.workout.startWorkout}
      </Button>

      <Dialog open={showPicker} onOpenChange={setShowPicker}>
        <DialogContent className="max-h-[80dvh]">
          <DialogHeader>
            <DialogTitle>{t.workout.changeDay}</DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            {program.sessions.map((s) => {
              const isSelected = s.id === selectedSession?.id;
              return (
                <button
                  key={s.id}
                  aria-pressed={isSelected}
                  type="button"
                  onClick={() => {
                    setSelectedId(s.id);
                    setShowPicker(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition-colors hover:bg-accent",
                    isSelected && "bg-accent"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      isSelected ? "border-primary" : "border-muted-foreground/30"
                    )}
                  >
                    {isSelected && (
                      <div className="h-2.5 w-2.5 rounded-full bg-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium [overflow-wrap:anywhere]">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {dayLabels[s.dayOfWeek % 7]} &middot;{" "}
                      {t.workout.exerciseCount(s.exercises.length)}
                    </p>
                  </div>
                  {s.id === todaySession?.id && (
                    <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                      {t.workout.today}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// useSearchParams needs a Suspense boundary for static prerendering; the
// fallback is what ends up in the precached HTML.
export default function WorkoutPlanPage() {
  return (
    <Suspense fallback={<WorkoutPlanSkeleton />}>
      <WorkoutPlanPageInner />
    </Suspense>
  );
}
