"use client";

import { useEffect, useState } from "react";
import { atStartOfDay } from "@/lib/utils/date";

// A standalone tracker can stay open across midnight, including in the background.
export function useToday() {
  const [today, setToday] = useState(() => atStartOfDay(new Date()));
  useEffect(() => {
    function refresh() {
      const current = atStartOfDay(new Date());
      setToday((previous) => previous.getTime() === current.getTime() ? previous : current);
    }
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const timeout = setTimeout(refresh, Math.max(0, tomorrow.getTime() - Date.now()));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [today]);
  return today;
}
