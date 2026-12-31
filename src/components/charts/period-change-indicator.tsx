"use client";

import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import type { PeriodChange } from "@/lib/charts/domain";
import { useFormat } from "@/lib/i18n/use-format";
import { cn } from "@/lib/utils";

interface PeriodChangeIndicatorProps {
  change: PeriodChange;
  unit?: string;
  variant?: "absolute-and-percent" | "percent-points";
  className?: string;
}

export function PeriodChangeIndicator({
  change,
  unit = "",
  variant = "absolute-and-percent",
  className,
}: PeriodChangeIndicatorProps) {
  const { formatNumber } = useFormat();
  const percentOnly = variant === "percent-points";
  const value = change.absolute;
  const Arrow = value > 0 ? ArrowUpRight : ArrowDownRight;
  const Trend = value > 0 ? TrendingUp : TrendingDown;
  const signed = (n: number) => `${n > 0 ? "+" : ""}${formatNumber(n)}`;
  return (
    <p className={cn(
      "flex flex-wrap items-center gap-x-1.5 font-bold tracking-tight tabular-nums",
      percentOnly ? "text-[1.65rem] leading-tight" : "text-lg",
      value === 0 ? "text-muted-foreground" : value > 0 ? "text-success" : "text-destructive",
      className
    )}>
      {percentOnly ? (
        <span className="flex items-center whitespace-nowrap">
          {signed(value)}%
          {value !== 0 && <Arrow className="ml-1 size-[1em]" strokeWidth={2.6} />}
        </span>
      ) : (
        <>
          <span className="flex items-center gap-1 whitespace-nowrap">
            {value !== 0 && <Trend className="size-5" />}
            {signed(change.absolute)} {unit}
          </span>
          <span className={cn(
            "rounded-full px-2 py-1 text-xs font-semibold whitespace-nowrap",
            value > 0 ? "bg-success-soft" : value < 0 ? "bg-destructive/10" : "bg-muted"
          )}>
            {signed(change.percent)}%
          </span>
        </>
      )}
    </p>
  );
}
