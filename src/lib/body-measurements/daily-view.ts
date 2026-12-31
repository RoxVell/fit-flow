import { compareByDate } from "@/lib/utils/date";
import { BODY_METRIC_FIELDS, calendarDayKey, hasBodyMetricValue, type BodyMetricValues } from "@/lib/body-measurements/metrics";
import type { BodyMeasurementEntity } from "@/lib/db/types";

export type DailyBodyView = BodyMetricValues & { date: string };

export function buildDailyBodyViews(
  snapshots: BodyMeasurementEntity[]
): DailyBodyView[] {
  const byDay = new Map<string, DailyBodyView>();
  const sorted = [...snapshots].sort((a, b) => compareByDate(a.updatedAt, b.updatedAt));
  for (const snapshot of sorted) {
    const date = calendarDayKey(snapshot.date);
    const view = byDay.get(date) ?? { date };
    for (const field of BODY_METRIC_FIELDS) {
      const value = snapshot[field];
      if (hasBodyMetricValue(value)) view[field] = value;
    }
    byDay.set(date, view);
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** History shows each original entry, including several measurements on one day. */
export function buildMeasurementHistory(snapshots: BodyMeasurementEntity[]) {
  const sorted = snapshots.slice().sort((a, b) =>
    compareByDate(a.date, b.date) || compareByDate(a.updatedAt, b.updatedAt)
  );
  const history = [];
  let previous: number | undefined;
  for (const entry of sorted) {
    // Skip entries without weight when comparing successive weigh-ins.
    const delta = entry.weight != null && previous != null
      ? Math.round((entry.weight - previous) * 100) / 100
      : null;
    if (entry.weight != null) previous = entry.weight;
    history.push({ entry, delta });
  }
  return history.reverse();
}

/** Oldest to newest for the dashboard sparkline, with the current weight last. */
export function getRecentWeights(views: DailyBodyView[]): number[] {
  return views.map((view) => view.weight).filter(hasBodyMetricValue).slice(-12);
}
