"use client";

import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { enUS, ru } from "date-fns/locale";
import type { Locale as DateFnsLocale } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/exercises/types";

const DATE_FNS_LOCALE: Record<Locale, DateFnsLocale> = {
  en: enUS,
  ru,
};

interface DatePickerProps {
  id?: string;
  value: Date;
  onChange: (date: Date) => void;
  locale: Locale;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  compact?: boolean;
}

export function DatePicker({
  id,
  value,
  onChange,
  locale,
  placeholder,
  className,
  disabled,
  compact = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const dateFnsLocale = DATE_FNS_LOCALE[locale];
  // Cached PWA HTML can be older than the browser's local date. Keep the
  // server and hydration text identical, then format the client's value.
  const label = useHydrated()
    ? value.toLocaleDateString(locale === "ru" ? "ru-RU" : "en-US", {
        weekday: compact ? undefined : "short", month: compact ? "2-digit" : "short", day: compact ? "2-digit" : "numeric", year: "numeric",
      })
    : placeholder ?? "\u00a0";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        disabled={disabled}
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-lg border-0 bg-muted/50 px-3 text-sm font-normal transition-colors hover:bg-muted/70 disabled:opacity-50",
          compact && "gap-1 px-2 text-xs tabular-nums",
          className
        )}
      >
        <span className="whitespace-nowrap">{label}</span>
        <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(date) => {
            if (date) {
              onChange(date);
              setOpen(false);
            }
          }}
          locale={dateFnsLocale}
        />
      </PopoverContent>
    </Popover>
  );
}
