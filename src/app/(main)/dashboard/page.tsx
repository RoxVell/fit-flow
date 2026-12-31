"use client";

import { useActiveProgram, useRecentWeights, useWorkoutDraft } from "@/lib/hooks/use-data";
import { useToday } from "@/lib/hooks/use-today";
import { scheduledSession } from "@/lib/workout/schedule";
import { Greeting } from "@/components/dashboard/greeting";
import { SmartStats } from "@/components/dashboard/smart-stats";
import { RecentPRs } from "@/components/dashboard/recent-prs";
import { WorkoutHistory } from "@/components/workout/workout-history";
import { ProgressChart } from "@/components/dashboard/progress-chart";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const weights = useRecentWeights();
  const program = useActiveProgram();
  const draft = useWorkoutDraft();
  const today = useToday();

  if (!weights || draft === undefined || program === undefined) {
    return (
      <div className="app-page">
        <Skeleton className="h-8 w-2/3 rounded-2xl" />
        <Skeleton className="h-26 w-full rounded-2xl" />
      </div>
    );
  }

  const session = scheduledSession(program?.sessions ?? [], today.getDay());
  return (
    <div className="app-page gap-3.5">
      <Greeting today={today} showDate={!!session || !!draft?.activeWorkoutId} />
      <SmartStats today={today} session={session} draft={draft} weights={weights} />
      <ProgressChart />
      <RecentPRs />
      <WorkoutHistory preview />
    </div>
  );
}
