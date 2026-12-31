import { describe, expect, it } from "vitest";
import {
  buildDailyBodyViews,
  buildMeasurementHistory,
  getRecentWeights,
} from "@/lib/body-measurements/daily-view";
import type { BodyMeasurementEntity } from "@/lib/db/types";

function snapshot(
  partial: Partial<BodyMeasurementEntity> & Pick<BodyMeasurementEntity, "id" | "date">
): BodyMeasurementEntity {
  return {
    revision: 1,
    updatedAt: partial.updatedAt ?? partial.date,
    ...partial,
  };
}

describe("buildDailyBodyViews", () => {
  it("uses the latest filled value for each metric and preserves the local calendar day", () => {
    const date = "2025-06-01";
    const newer = snapshot({ id: "2", date, updatedAt: date + "T20:00:00Z", weight: 81, rightArm: 33 });
    const older = snapshot({ id: "1", date, updatedAt: date + "T08:00:00Z", weight: 80, leftArm: 32, waist: 85 });

    expect(buildDailyBodyViews([newer, older])).toEqual([
      { date, weight: 81, waist: 85, leftArm: 32, rightArm: 33 },
    ]);
  });
});

describe("getRecentWeights", () => {
  it("returns an empty series when no weight was logged", () => {
    const result = getRecentWeights([
      { date: "2025-06-01", waist: 85 },
    ]);

    expect(result).toEqual([]);
  });

  it("skips days without weight when computing trend", () => {
    const result = getRecentWeights([
      { date: "2025-06-01", weight: 80 },
      { date: "2025-06-02", waist: 85 },
      { date: "2025-06-03", weight: 82 },
    ]);

    expect(result).toEqual([80, 82]);
  });

  it("limits the sparkline to the last twelve weigh-ins in order", () => {
    const views = Array.from({ length: 14 }, (_, i) => ({ date: `2025-06-${i + 10}`, weight: 70 + i }));
    const result = getRecentWeights(views);
    expect(result).toHaveLength(12);
    expect(result[0]).toBe(72);
    expect(result.at(-1)).toBe(83);
  });
});

describe("buildMeasurementHistory", () => {
  it("shows each snapshot with the difference from the previous recorded weight", () => {
    const earlier = snapshot({ id: "1", date: "2025-06-01", weight: 80.4 });
    const waist = snapshot({ id: "2", date: "2025-06-02", waist: 85 });
    const later = snapshot({ id: "3", date: "2025-06-03", weight: 80.1 });
    const latest = snapshot({ id: "4", date: "2025-06-03", updatedAt: "2025-06-03T19:00:00Z", weight: 80.1 });
    const input = [latest, earlier, waist, later];
    expect(buildMeasurementHistory(input)).toEqual([
      { entry: latest, delta: 0 },
      { entry: later, delta: -0.3 },
      { entry: waist, delta: null },
      { entry: earlier, delta: null },
    ]);
    expect(input).toEqual([latest, earlier, waist, later]);
  });
});
