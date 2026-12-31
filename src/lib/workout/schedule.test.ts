import { describe, expect, it } from "vitest";
import type { WorkoutSession } from "@/lib/db/types";
import { activeWorkoutUrl, scheduledSession } from "./schedule";

function session(id: string, dayOfWeek: number): WorkoutSession {
  return { id, name: id, programId: "program", dayOfWeek, sortOrder: 0, exercises: [] };
}

describe("scheduledSession", () => {
  const monday = session("Monday", 1);
  const friday = session("Friday", 5);
  const sessions = [friday, monday];

  it("uses the first of today's sessions even when stored out of order", () => {
    expect(scheduledSession([...sessions, session("Second", 1)], 1)).toBe(monday);
  });

  it("picks the nearest session on a rest day, including next week", () => {
    expect(scheduledSession(sessions, 3)).toBe(friday);
    expect(scheduledSession(sessions, 6)).toBe(monday);
    expect(scheduledSession(sessions, 0)).toBe(monday);
  });

  it("leaves an empty plan unselected", () => {
    expect(scheduledSession([], 1)).toBeUndefined();
  });
});

it("resumes a workout with or without a session ID", () => {
  expect(activeWorkoutUrl("day #1")).toBe("/workout/active?session=day%20%231");
  expect(activeWorkoutUrl(null)).toBe("/workout/active");
});
