"use client";

import { useState } from "react";
import { ChevronDown, Maximize2, Minimize2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { computePeriodChange } from "@/lib/charts/domain";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import type { ExerciseDetailedHistorySession } from "@/lib/workout/exercise-stats";

interface HistoryAccordionProps {
  sessions: ExerciseDetailedHistorySession[];
}

export function HistoryAccordion({ sessions }: HistoryAccordionProps) {
  const t = useT();
  const { formatHistoryDate, formatNumber, locale } = useFormat();
  const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const [openSet, setOpenSet] = useState<Set<number>>(new Set());

  const setTypeLabel: Record<string, string> = {
    warmup: t.progress.warmupSet,
    dropset: t.progress.dropsetSet,
  };

  const toggle = (i: number) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const allOpen = sessions.length > 0 && sessions.every((_, i) => openSet.has(i));
  const toggleAll = () => setOpenSet(allOpen ? new Set() : new Set(sessions.map((_, i) => i)));

  if (sessions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">{t.progress.history}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
            {t.progress.noData}
          </div>
        </CardContent>
      </Card>
    );
  }

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <CardTitle className="text-sm font-medium">{t.progress.exerciseHistory}</CardTitle>
          <button
            type="button"
            onClick={toggleAll}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {allOpen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" /> {t.progress.collapseAll}
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" /> {t.progress.expandAll}
              </>
            )}
          </button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border/50">
          {sorted.map((session, i) => {
            const isOpen = openSet.has(i);
            const excluded = Boolean(session.excludeFromStats);
            let change = null;
            if (!excluded && session.bestE1RM > 0) {
              for (let k = i + 1; k < sorted.length; k++) {
                const previous = sorted[k];
                if (!previous.excludeFromStats && previous.bestE1RM > 0) {
                  change = computePeriodChange([previous.bestE1RM, session.bestE1RM]);
                  break;
                }
              }
            }

            return (
              <div key={i}>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-muted/20 transition-colors"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-1">
                    <span className="text-sm text-muted-foreground max-[380px]:text-xs">
                      {formatHistoryDate(session.date)}
                    </span>
                    {excluded && (
                      <span className="rounded-full border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {t.workout.excludedFromStats}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right tabular-nums">
                      <p className={cn("text-sm font-semibold", excluded && "text-muted-foreground")}>
                        {decimal.format(session.bestE1RM)} {t.dashboard.kg}
                      </p>
                      {change && (
                        <p className={cn(
                          "text-xs font-medium",
                          !change.absolute ? "text-muted-foreground" : change.absolute > 0 ? "text-success" : "text-destructive"
                        )}>
                          {change.absolute > 0 ? "+" : ""}{decimal.format(change.absolute || 0)} {t.dashboard.kg}
                          {` (${change.percent > 0 ? "+" : ""}${formatNumber(change.percent || 0)}%)`}
                        </p>
                      )}
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform",
                        isOpen && "rotate-180"
                      )}
                    />
                  </div>
                </button>

                <div
                  aria-hidden={!isOpen}
                  className={cn(
                    "grid transition-all duration-200",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="space-y-0.5 px-4 pb-3 pl-9">
                      {session.notes ? (
                        <p className="mb-1.5 text-xs italic text-muted-foreground [overflow-wrap:anywhere]">
                          {session.notes}
                        </p>
                      ) : null}
                      {session.sets
                        .map((s, j) => (
                          <div
                            key={j}
                            className={cn(
                              "grid grid-cols-[auto_1fr_auto] gap-2 text-xs",
                              s.type === "warmup" || s.type === "dropset"
                                ? "text-muted-foreground"
                                : "text-foreground"
                            )}
                          >
                            <span className="w-4 text-right tabular-nums text-muted-foreground">
                              {s.setOrder + 1}
                            </span>
                            <span className="tabular-nums">
                              {formatNumber(s.weight)} {t.dashboard.kg} × {s.reps}
                            </span>
                            {(s.excludeFromStats || setTypeLabel[s.type]) && (
                              <span className="text-[10px] text-muted-foreground italic">
                                {s.excludeFromStats ? t.workout.excludedFromStats : setTypeLabel[s.type]}
                              </span>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
