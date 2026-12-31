"use client";

import { useRef } from "react";
import { CircleX, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { exerciseUi } from "@/lib/exercises/ui";
import { useLocale } from "@/lib/i18n/locale-context";

export function ExerciseSearch({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  const ui = exerciseUi[useLocale()];
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        placeholder={ui.searchPlaceholder}
        aria-label={ui.searchPlaceholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 px-9"
      />
      {value && (
        <button
          type="button"
          className="absolute inset-y-0 right-0 grid w-9 place-items-center text-muted-foreground"
          aria-label={ui.clearSearch}
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <CircleX className="size-4" />
        </button>
      )}
    </div>
  );
}
