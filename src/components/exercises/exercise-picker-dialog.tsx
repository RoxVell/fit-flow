"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { ExercisePickerRow } from "@/components/exercises/exercise-picker-row";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ExerciseSearch } from "./exercise-search";
import { pickLocalized } from "@/lib/exercises/locale";
import { BODY_PART_LABELS, labelFor } from "@/lib/exercises/labels";
import { exerciseUi } from "@/lib/exercises/ui";
import { useSortedExerciseLibrary } from "@/lib/hooks/use-sorted-exercise-library";
import { useLocale } from "@/lib/i18n/locale-context";

interface ExercisePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  excludeIds?: Set<string>;
  onlyUsed?: boolean;
  replacementSourceId?: string;
  onSelect: (exerciseId: string) => void;
  emptyMessage?: string;
  emptyMessageAllExcluded?: string;
  showAddAction?: boolean;
}

export function ExercisePickerDialog(props: ExercisePickerDialogProps) {
  if (!props.open) return null;

  return <ExercisePickerDialogContent {...props} />;
}

function ExercisePickerDialogContent({
  onOpenChange,
  title,
  excludeIds,
  onlyUsed = false,
  replacementSourceId,
  onSelect,
  emptyMessage,
  emptyMessageAllExcluded,
  showAddAction = false,
}: ExercisePickerDialogProps) {
  const locale = useLocale();
  const ui = exerciseUi[locale];
  const [search, setSearch] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const filters = useMemo(
    () => ({ search: search.trim() || undefined }),
    [search]
  );
  const { exercises, loading, usageCounts, preferredIds } = useSortedExerciseLibrary(filters, replacementSourceId);

  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;

    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active instanceof HTMLInputElement) {
        active.blur();
      }
      listRef.current?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  const items = useMemo(() => {
    let result = exercises?.filter((e) => !excludeIds?.has(e.id)) ?? [];
    if (onlyUsed) {
      result = result.filter((e) => (usageCounts?.get(e.id) ?? 0) > 0);
    }
    return result;
  }, [exercises, excludeIds, onlyUsed, usageCounts]);

  const groups = useMemo(() => {
    if (onlyUsed || search.trim()) return [{ label: null, items }];
    const preferred = new Set(preferredIds);
    const sourcePart = exercises?.find((item) => item.id === replacementSourceId)?.bodyPart;
    // Keep previous replacements in recency order. Rank matching muscles first
    // inside the remaining groups without disturbing usage or alphabetical ties.
    const byBodyPart = (a: typeof items[number], b: typeof items[number]) =>
      Number(b.bodyPart === sourcePart) - Number(a.bodyPart === sourcePart);
    const preferredItems = items.filter((item) => preferred.has(item.id));
    const recentItems = items.filter((item) => !preferred.has(item.id) && (usageCounts?.get(item.id) ?? 0) > 0);
    const otherItems = items.filter((item) => !preferred.has(item.id) && (usageCounts?.get(item.id) ?? 0) === 0);
    return [
      { label: ui.previousReplacements, items: preferredItems },
      { label: ui.recentExercises, items: recentItems.sort(byBodyPart) },
      { label: preferredItems.length || recentItems.length ? ui.allExercises : null, items: otherItems.sort(byBodyPart) },
    ].filter((group) => group.items.length > 0);
  }, [items, onlyUsed, search, preferredIds, usageCounts, ui, exercises, replacementSourceId]);

  const handleSelect = (exerciseId: string) => {
    onSelect(exerciseId);
    onOpenChange(false);
  };

  const renderItem = (ex: (typeof items)[number]) => {
    const name = pickLocalized(ex.name, locale);
    const count = usageCounts?.get(ex.id) ?? 0;
    return (
      <ExercisePickerRow
        key={ex.id}
        name={name}
        thumbnailUri={ex.thumbnailUri}
        subtitle={labelFor(BODY_PART_LABELS, ex.bodyPart, locale)}
        usageCount={count}
        usageLabel={count > 0 ? ui.usageTimes(count) : undefined}
        onClick={() => handleSelect(ex.id)}
        action={
          showAddAction ? (
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-muted-foreground/20">
              <Plus className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          ) : undefined
        }
      />
    );
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[85dvh] max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md"
        initialFocus={(openType) => {
          if (openType !== "touch") return true;
          return listRef.current ?? false;
        }}
      >
        <DialogHeader className="shrink-0 pl-4 pr-11 pt-4 pb-2">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="shrink-0 px-4 pb-3">
          <ExerciseSearch value={search} onChange={(query) => {
            setSearch(query);
            listRef.current?.scrollTo(0, 0);
          }} />
        </div>

        <div
          ref={listRef}
          tabIndex={-1}
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain px-2 pb-4 outline-none [-webkit-overflow-scrolling:touch]"
        >
          {loading ? (
            <div className="space-y-1 px-2">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="px-2 py-8 text-center text-sm text-muted-foreground">
              {search.trim() ? (emptyMessage ?? ui.noResults) : (emptyMessageAllExcluded ?? emptyMessage ?? ui.noResults)}
            </p>
          ) : (
            <div className="space-y-0.5">
              {groups.map((group, index) => (
                <div key={group.label ?? "results"} className="space-y-0.5">
                  {group.label && (
                    <p className={`px-2 pb-1 text-xs font-medium text-muted-foreground ${index ? "pt-3" : "pt-1"}`}>
                      {group.label}
                    </p>
                  )}
                  {group.items.map(renderItem)}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
