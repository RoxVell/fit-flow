"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, Dumbbell } from "lucide-react";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { useSessionProgram } from "@/lib/hooks/use-data";
import { activeWorkoutUrl } from "@/lib/workout/schedule";
import type { WorkoutDraft, WorkoutSession } from "@/lib/db/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function WeightTrend({ weights }: { weights: number[] }) {
  if (weights.length < 2) return null;
  const min = Math.min(...weights);
  const range = Math.max(...weights) - min;
  const points = weights.map((weight, i) => ({
    x: 2 + i * 96 / (weights.length - 1),
    y: range ? 19 - ((weight - min) / range) * 15 : 11,
  }));
  return (
    <svg aria-hidden viewBox="0 0 102 23" className="mt-1 h-5 w-full text-brand" fill="none">
      <polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="98" cy={points.at(-1)?.y} r="3" fill="currentColor" />
    </svg>
  );
}

interface SmartStatsProps {
  draft: WorkoutDraft | null;
  session: WorkoutSession | undefined;
  today: Date;
  weights: number[];
}

export function SmartStats({ session, draft, today, weights }: SmartStatsProps) {
  const t = useT();
  const { formatNumber } = useFormat();
  const running = Boolean(draft?.activeWorkoutId);
  const original = useSessionProgram(running ? draft?.sessionId ?? undefined : undefined);
  const name = running
    ? original?.sessions.find((s) => s.id === draft?.sessionId)?.name ?? t.workout.title
    : session?.name;
  const weight = weights.at(-1);
  const hasPlan = running || !!session;

  return (
    <div className={cn("grid gap-3", hasPlan && "grid-cols-[minmax(0,1.9fr)_minmax(6.25rem,1fr)]")}>
      {hasPlan ? (
        <Link
          href={running ? activeWorkoutUrl(draft?.sessionId ?? null) : "/workout"}
          className="panel relative isolate flex min-h-[110px] flex-col justify-between overflow-hidden bg-brand-soft px-4 py-3 max-[380px]:px-2.5"
        >
          <span aria-hidden className="absolute inset-y-1 right-[1%] -z-10 flex w-[46%] items-center justify-center max-[390px]:w-[42%]">
            <span className="absolute left-[12%] aspect-square w-[96%] rounded-full border-[13px] border-[#ffd4af] dark:border-[#5b321d]" />
            <span className="workout-art relative size-full" />
          </span>
          <span className="text-[11px] font-bold text-brand uppercase">
            {running ? t.dashboard.inProgress : session?.dayOfWeek === today.getDay() ? t.workout.today : t.dashboard.next}
          </span>
          <span className="line-clamp-2 w-[56%] text-[clamp(20px,6.5vw,28px)] leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">
            {name}
          </span>
          <span className="mt-2 flex w-fit items-center gap-1 text-[clamp(11px,3vw,13px)] font-medium whitespace-nowrap">
            {running ? t.dashboard.resume : (
              <>
                <span className="max-[350px]:sr-only">{t.workout.exerciseCount(session?.exercises.length ?? 0)}</span>
                <span aria-hidden className="min-[350px]:hidden">{t.programs.exerciseShort(session?.exercises.length ?? 0)}</span>
              </>
            )}
            <ArrowRight className="size-4 shrink-0 text-brand" strokeWidth={3} />
          </span>
        </Link>
      ) : (
        <section className="panel p-4">
          <Dumbbell className="mb-2 size-8 rotate-45 text-brand" />
          <h2 className="text-xl font-semibold">{t.dashboard.startProgram}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.workout.createInPrograms}</p>
          <Link className={buttonVariants({ className: "mt-5 h-12 w-full rounded-xl" })} href="/programs/create">
            {t.programs.createNew}
          </Link>
        </section>
      )}
      <Link
        href="/progress/body/log"
        className={cn("panel flex justify-between p-3", hasPlan ? "flex-col" : "items-center")}
      >
        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            {t.dashboard.weight}
            {hasPlan && <ChevronRight className="size-4 text-brand" />}
          </div>
          <p className="mt-1 text-[clamp(20px,5.8vw,25px)] leading-tight font-bold tracking-tight">
            {weight == null ? t.common.emDash : formatNumber(weight)}
            {weight != null && <span className="ml-1 text-xs font-medium text-muted-foreground">{t.dashboard.kg}</span>}
          </p>
        </div>
        {hasPlan && weight != null ? <WeightTrend weights={weights} /> : (
          <span className={cn("text-xs font-semibold text-brand", !hasPlan && "rounded-xl bg-brand-soft px-5 py-3 text-sm")}>
            {t.dashboard.logWeight}
          </span>
        )}
      </Link>
    </div>
  );
}
