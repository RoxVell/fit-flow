import type { WorkoutSession } from "@/lib/db/types";

/** On rest days both the dashboard and the plan default to the next session. */
export function scheduledSession(sessions: WorkoutSession[], weekday: number): WorkoutSession | undefined {
  for (let offset = 0; offset < 7; offset++) {
    const session = sessions.find((s) => s.dayOfWeek === (weekday + offset) % 7);
    if (session) return session;
  }
  return sessions[0];
}

export function activeWorkoutUrl(sessionId: string | null) {
  return sessionId ? `/workout/active?session=${encodeURIComponent(sessionId)}` : "/workout/active";
}
