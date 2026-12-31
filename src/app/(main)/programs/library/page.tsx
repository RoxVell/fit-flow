"use client";

import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/utils";
import { usePrograms } from "@/lib/hooks/use-data";
import { useExerciseLookup } from "@/lib/hooks/use-exercise-lookup";
import { deleteProgram, setActiveProgram } from "@/lib/repositories/programs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { ExerciseLibraryList } from "@/components/exercises/exercise-library-list";
import { Plus, Pencil, Library, LayoutList, Trash2 } from "lucide-react";
import Link from "next/link";

export default function ProgramsPage() {
  const t = useT();
  const [view, setView] = useState<"programs" | "exercises">("programs");

  const views = [
    { value: "programs" as const, label: t.programs.title, icon: Library },
    { value: "exercises" as const, label: t.programs.exercisesTab, icon: LayoutList },
  ];

  return (
    <div className="flex flex-col h-full pt-[env(safe-area-inset-top)]">
      <div className="px-4 pt-4 pb-3 shrink-0">
        <h1 className="page-title mb-4">{t.programs.title}</h1>
        <SegmentedTabs
          selectionMode="tabs"
          items={views}
          value={view}
          onChange={setView}
          ariaLabel={t.programs.title}
          truncate={false}
        />
      </div>

      {view === "programs" ? <ProgramsView /> : <ExercisesView />}
    </div>
  );
}

function ProgramsView() {
  const t = useT();
  const { dayLabels, dayOptions } = useFormat();
  const programs = usePrograms();
  const { getName } = useExerciseLookup();
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  const handleSetActive = async (id: string) => {
    if (activatingId) return;
    setActivatingId(id);
    await setActiveProgram(id).catch(() => undefined);
    setActivatingId(null);
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteProgram(pendingDelete.id);
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-8">
      <div className="flex items-center justify-between gap-1">
        <h2 className="font-semibold max-[380px]:text-sm">{t.programs.yourPrograms}</h2>
        <Link href="/programs/create" className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1 px-2 text-xs" })}>
          <Plus className="size-3.5" />{t.programs.createNew}
        </Link>
      </div>
      {programs?.length === 0 && (
        <p className="panel p-4 text-center text-sm text-muted-foreground">{t.programs.noPrograms}</p>
      )}

      {programs?.map((prog) => {
        const active = activatingId ? activatingId === prog.id : prog.isActive;
        const days = new Set(prog.sessions.map((session) => session.dayOfWeek));
        return (
          <Card key={prog.id} className="overflow-hidden pb-0">
            <CardContent className="p-0">
              <div className="px-4 pb-4">
                <div className="flex items-center gap-1.5">
                  <label className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1">
                    <input
                      type="radio"
                      name="active-program"
                      checked={active}
                      disabled={activatingId != null && !active}
                      aria-label={`${t.programs.setActive}: ${prog.name}`}
                      onChange={() => void handleSetActive(prog.id)}
                      className={cn("peer size-4 accent-primary", active && "sr-only")}
                    />
                    <span className={cn("max-w-full font-bold [overflow-wrap:anywhere]", active ? "text-xl" : "text-base")}>
                      {prog.name}
                    </span>
                    {active && (
                      <span className="rounded-full bg-success-soft px-3 py-0.5 text-xs font-medium text-success peer-focus-visible:ring">
                        {t.programs.active}
                      </span>
                    )}
                  </label>
                  <Link href={`/programs/create?edit=${encodeURIComponent(prog.id)}`}
                    className={buttonVariants({ variant: "ghost", size: "sm", className: "gap-1 px-1 text-xs" })}>
                    <Pencil className="size-3" />{t.programs.edit}
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={t.programs.deleteProgram}
                    onClick={() => setPendingDelete({ id: prog.id, name: prog.name })}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                {prog.description && (
                  <p className="mt-1 whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">{prog.description}</p>
                )}
                <p className={cn("mt-1 text-xs font-medium", !active && "w-fit rounded-full bg-secondary px-2 py-1 text-secondary-foreground")}>
                  {active ? t.programs.weekly(prog.sessions.length) : t.programs.daysSessions(days.size, prog.sessions.length)}
                </p>
                {active && (
                  <div className="mt-3 grid grid-cols-7 gap-1">
                    {dayOptions.map(({ value, label }) => (
                      <span key={value} className={cn("rounded-xl py-2 text-center text-xs font-medium capitalize",
                        days.has(value) ? "bg-brand-soft text-brand" : "bg-muted text-muted-foreground")}>
                        {label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="divide-y border-t">
                {prog.sessions.map((session) => (
                  <div key={session.id} className="grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-2 gap-y-1.5 px-4 py-3">
                    <span className="text-xs font-medium text-muted-foreground uppercase">{dayLabels[session.dayOfWeek]}</span>
                    <span className="font-medium [overflow-wrap:anywhere]">{session.name}</span>
                    <span className="text-xs text-muted-foreground">{t.programs.exerciseShort(session.exercises.length)}</span>
                    <div className="col-span-2 col-start-2 flex min-w-0 flex-wrap gap-1">
                      {session.exercises.map((se) => (
                        <span key={se.id} className="rounded-md bg-muted px-2 py-0.5 text-xs leading-snug [overflow-wrap:anywhere]">
                          {getName(se.exerciseId, se.exercise?.name ?? t.programs.unknownExercise)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      <ConfirmDialog
        open={!!pendingDelete}
        title={t.programs.deleteProgram}
        description={t.programs.deleteProgramConfirm(pendingDelete?.name ?? "")}
        confirmLabel={t.programs.delete}
        cancelLabel={t.programs.cancel}
        pendingLabel={t.programs.deleting}
        destructive
        pending={deleting}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function ExercisesView() {
  return (
    <div className="flex flex-col flex-1 min-h-0">
      <ExerciseLibraryList />
    </div>
  );
}
