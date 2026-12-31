import { countRu } from "@/lib/i18n/count-ru";
import type { Locale } from "./types";

export const exerciseUi: Record<
  Locale,
  {
    searchPlaceholder: string;
    clearSearch: string;
    relativeLoad: string;
    unavailable: string;
    all: string;
    noResults: string;
    loading: string;
    overview: string;
    instructions: string;
    tips: string;
    commonMistakes: string;
    muscles: string;
    equipment: string;
    filters: string;
    mechanics: string;
    exercises: string;
    exerciseCount: (n: number) => string;
    recentExercises: string;
    previousReplacements: string;
    allExercises: string;
    usageTimes: (n: number) => string;
  }
> = {
  en: {
    searchPlaceholder: "Search exercises...",
    clearSearch: "Clear search",
    relativeLoad: "Relative muscle load",
    unavailable: "Could not load the exercise. Check your connection and try again.",
    all: "All",
    noResults: "No exercises found",
    loading: "Loading exercises...",
    overview: "Overview",
    instructions: "Instructions",
    tips: "Tips",
    commonMistakes: "Mistakes",
    muscles: "Muscles",
    equipment: "Equipment",
    filters: "Filters",
    mechanics: "Mechanics",
    exercises: "Exercises",
    exerciseCount: (n) => n === 1 ? "1 exercise" : `${n} exercises`,
    recentExercises: "Recent exercises",
    previousReplacements: "Previous replacements",
    allExercises: "All exercises",
    usageTimes: (n) => n === 1 ? "1 time" : `${n} times`,
  },
  ru: {
    searchPlaceholder: "Поиск упражнений...",
    clearSearch: "Очистить поиск",
    relativeLoad: "Относительная нагрузка на мышцы",
    unavailable: "Не удалось загрузить упражнение. Проверьте подключение и попробуйте снова.",
    all: "Все",
    noResults: "Упражнения не найдены",
    loading: "Загрузка упражнений...",
    overview: "Обзор",
    instructions: "Техника",
    tips: "Советы",
    commonMistakes: "Ошибки",
    muscles: "Мышцы",
    equipment: "Оборудование",
    filters: "Фильтры",
    mechanics: "Механика",
    exercises: "Упражнения",
    exerciseCount: (n) => countRu(n, "упражнение", "упражнения", "упражнений"),
    recentExercises: "Недавние упражнения",
    previousReplacements: "Предыдущие замены",
    allExercises: "Все упражнения",
    usageTimes: (n) => countRu(n, "раз", "раза", "раз"),
  },
};
