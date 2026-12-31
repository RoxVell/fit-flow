"use client";

import { useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Dumbbell } from "lucide-react";
import { ExercisePickerRow } from "@/components/exercises/exercise-picker-row";
import { ExerciseSearch } from "./exercise-search";
import { cn } from "@/lib/utils";
import { ExerciseDetailSheet } from "@/components/exercises/exercise-detail-sheet";
import { useSortedExerciseLibrary } from "@/lib/hooks/use-sorted-exercise-library";
import { pickLocalized } from "@/lib/exercises/locale";
import {
  BODY_PART_LABELS,
  LATERALITY_LABELS,
  labelFor,
} from "@/lib/exercises/labels";
import { exerciseUi } from "@/lib/exercises/ui";
import { useLocale } from "@/lib/i18n/locale-context";
import type { BodyPart } from "@/lib/exercises/types";

const BODY_PARTS: BodyPart[] = [
  "CHEST",
  "BACK",
  "SHOULDERS",
  "BICEPS",
  "TRICEPS",
  "LEGS",
  "GLUTEUS",
  "ABS",
  "FOREARMS",
];

export function ExerciseLibraryList() {
  "use no memo"; // TanStack Virtual exposes mutable measurements through its instance.
  const locale = useLocale();
  const ui = exerciseUi[locale];
  const [search, setSearch] = useState("");
  const [bodyPart, setBodyPart] = useState<BodyPart | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      bodyPart,
    }),
    [search, bodyPart]
  );
  const { exercises, loading, usageCounts } = useSortedExerciseLibrary(filters);

  const parentRef = useRef<HTMLDivElement>(null);
  const items = exercises ?? [];

  // This component opts out above; the installed lint still reports this API.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 74,
    getItemKey: (index) => items[index].id,
    gap: 4,
    overscan: 6,
  });

  const openDetail = (id: string) => {
    setSelectedId(id);
    setDetailOpen(true);
  };

  return (
    <>
      <div className="px-4 pb-2 mb-2 space-y-3 shrink-0">
        <p role="status" className="text-xs text-muted-foreground">
          {loading ? ui.loading : ui.exerciseCount(items.length)}
        </p>

        <ExerciseSearch value={search} onChange={(query) => {
          setSearch(query);
          parentRef.current?.scrollTo(0, 0);
        }} />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {[null, ...BODY_PARTS].map((bp) => (
            <button
              type="button"
              key={bp ?? "all"}
              aria-pressed={bodyPart === bp}
              className={cn(
                "shrink-0 rounded-lg border px-2 py-1 text-xs font-medium",
                bodyPart === bp && "border-transparent bg-action text-primary-foreground"
              )}
              onClick={() => {
                setBodyPart(bodyPart === bp ? null : bp);
                parentRef.current?.scrollTo(0, 0);
              }}
            >
              {bp === null ? ui.all : labelFor(BODY_PART_LABELS, bp, locale)}
            </button>
          ))}
        </div>
      </div>

      <div ref={parentRef} className="flex-1 overflow-y-auto px-4 pt-1 pb-4 min-h-0">
        {loading ? (
          <div className="panel overflow-hidden">
            <div className="space-y-0 divide-y divide-border">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse bg-muted/40" />
              ))}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
            <Dumbbell className="h-8 w-8" />
            <p className="text-sm">{ui.noResults}</p>
          </div>
        ) : (
          <div role="list" aria-label={ui.exercises} className="panel overflow-hidden">
            <div
              style={{ height: `${virtualizer.getTotalSize()}px` }}
              className="relative w-full"
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const ex = items[virtualRow.index];
                const name = pickLocalized(ex.name, locale);
                const count = usageCounts?.get(ex.id) ?? 0;
                return (
                  <div
                    role="listitem"
                    key={ex.id}
                    data-index={virtualRow.index}
                    ref={virtualizer.measureElement}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <ExercisePickerRow
                      name={name}
                      thumbnailUri={ex.thumbnailUri}
                      subtitle={[
                        labelFor(BODY_PART_LABELS, ex.bodyPart, locale),
                        labelFor(LATERALITY_LABELS, ex.laterality, locale),
                      ].join(" · ")}
                      usageCount={count}
                      usageLabel={count > 0 ? ui.usageTimes(count) : undefined}
                      onClick={() => openDetail(ex.id)}
                      className="rounded-none px-3"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ExerciseDetailSheet
        exerciseId={selectedId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </>
  );
}

