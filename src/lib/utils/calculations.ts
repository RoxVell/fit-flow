export function calculatePace(durationMinutes: number, distanceKm: number): number {
  if (distanceKm === 0) return 0;
  return Math.round((durationMinutes / distanceKm) * 100) / 100;
}

export function formatPace(minPerKm: number, locale: "en" | "ru" = "en"): string {
  if (minPerKm === 0) return "--";
  const roundedSeconds = Math.round(minPerKm * 60);
  const min = Math.floor(roundedSeconds / 60);
  const sec = roundedSeconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")} ${locale === "ru" ? "мин/км" : "/km"}`;
}

export function formatDuration(minutes: number, locale: "en" | "ru" = "en"): string {
  if (minutes < 1) return locale === "ru" ? "< 1 мин" : "< 1 min";
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  if (locale === "ru") return h > 0 ? `${h} ч ${m} мин` : `${m} мин`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Workout elapsed clock (`05:03`), not rest (`5:03`). */
export function formatElapsedClock(minutes: number, seconds: number): string {
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}
