import type { Locale } from "./types";

type LabelMap = Record<string, { en: string; ru: string }>;

export const BODY_PART_LABELS: LabelMap = {
  ABS: { en: "Abs", ru: "Пресс" },
  BACK: { en: "Back", ru: "Спина" },
  BICEPS: { en: "Biceps", ru: "Бицепс" },
  CHEST: { en: "Chest", ru: "Грудь" },
  FOREARMS: { en: "Forearms", ru: "Предплечья" },
  GLUTEUS: { en: "Glutes", ru: "Ягодицы" },
  LEGS: { en: "Legs", ru: "Ноги" },
  SHOULDERS: { en: "Shoulders", ru: "Плечи" },
  TRICEPS: { en: "Triceps", ru: "Трицепс" },
};

export const EQUIPMENT_LABELS: LabelMap = {
  ASSISTED_MACHINE: { en: "Assisted machine", ru: "Тренажёр с поддержкой" },
  BARBELL: { en: "Barbell", ru: "Штанга" },
  BENCH: { en: "Bench", ru: "Скамья" },
  CABLE_MACHINE: { en: "Cable", ru: "Блок" },
  DIP_BARS: { en: "Dip bars", ru: "Брусья" },
  DUMBBELL: { en: "Dumbbell", ru: "Гантели" },
  EZ_BAR: { en: "EZ bar", ru: "EZ-гриф" },
  GYMNASTIC_RINGS: { en: "Rings", ru: "Кольца" },
  KETTLEBELL: { en: "Kettlebell", ru: "Гиря" },
  LANDMINE: { en: "Landmine", ru: "Лэндмайн" },
  MEDICINE_BALL: { en: "Medicine ball", ru: "Медбол" },
  PARALLETTES: { en: "Parallettes", ru: "Параллеты" },
  PLATE_LOADED_MACHINE: { en: "Plate machine", ru: "Тренажёр с дисками" },
  PLYO_BOX: { en: "Plyo box", ru: "Плио-бокс" },
  PULL_UP_BAR: { en: "Pull-up bar", ru: "Турник" },
  RACK: { en: "Rack", ru: "Стойка" },
  RESISTANCE_BAND: { en: "Band", ru: "Резинка" },
  SELECTORIZED_MACHINE: { en: "Machine", ru: "Тренажёр" },
  SLED: { en: "Sled", ru: "Сани" },
  SMITH_MACHINE: { en: "Smith machine", ru: "Смит" },
  SUSPENSION_TRAINER: { en: "Suspension", ru: "Петли TRX" },
  TRAP_BAR: { en: "Trap bar", ru: "Трэп-гриф" },
  TREADMILL: { en: "Treadmill", ru: "Беговая дорожка" },
  WEIGHT_PLATE: { en: "Plate", ru: "Диск" },
};

export const LATERALITY_LABELS: LabelMap = {
  BILATERAL: { en: "Bilateral", ru: "Двустороннее" },
  UNILATERAL: { en: "Unilateral", ru: "Одностороннее" },
  ALTERNATING: { en: "Alternating", ru: "Поочерёдное" },
};

export const MUSCLE_LABELS: LabelMap = {
  ABS_UPPER: { en: "Upper abs", ru: "Пресс · верхняя часть" },
  ABS_LOWER: { en: "Lower abs", ru: "Пресс · нижняя часть" },
  ABS_OBLIQUES: { en: "Obliques", ru: "Косые мышцы живота" },
  ADDUCTOR_LONGUS: { en: "Adductor longus", ru: "Длинная приводящая мышца" },
  ADDUCTOR_MAGNUS: { en: "Adductor magnus", ru: "Большая приводящая мышца" },
  BACK_INFRASPINATUS: { en: "Infraspinatus", ru: "Подостная мышца" },
  BACK_LATS: { en: "Lats", ru: "Широчайшие мышцы спины" },
  BACK_TERES_MAJOR: { en: "Teres major", ru: "Большая круглая мышца" },
  BACK_TERES_MINOR: { en: "Teres minor", ru: "Малая круглая мышца" },
  BACK_TRAPEZIUS_LOWER: { en: "Lower traps", ru: "Трапеция · нижняя часть" },
  BACK_TRAPEZIUS_MIDDLE: { en: "Middle traps", ru: "Трапеция · средняя часть" },
  BACK_TRAPEZIUS_UPPER: { en: "Upper traps", ru: "Трапеция · верхняя часть" },
  BICEPS_FEMORIS: { en: "Biceps femoris", ru: "Бицепс бедра" },
  BICEPS_LONG_HEAD: { en: "Biceps · long head", ru: "Бицепс · длинная головка" },
  BICEPS_SHORT_HEAD: { en: "Biceps · short head", ru: "Бицепс · короткая головка" },
  BRACHIORADIALIS: { en: "Brachioradialis", ru: "Плечелучевая мышца" },
  CHEST_BIG_SWING_MUSCLE: { en: "Serratus anterior", ru: "Передняя зубчатая мышца" },
  CHEST_LOWER: { en: "Lower chest", ru: "Грудные · нижняя часть" },
  CHEST_MIDDLE: { en: "Middle chest", ru: "Грудные · средняя часть" },
  CHEST_UPPER: { en: "Upper chest", ru: "Грудные · верхняя часть" },
  CLAVES_GASTROCNEMIUS: { en: "Gastrocnemius", ru: "Икроножная мышца" },
  CLAVES_SOLEUS_MUSCLE: { en: "Soleus", ru: "Камбаловидная мышца" },
  CLAVES_TRIBIALIS: { en: "Tibialis", ru: "Большеберцовая мышца" },
  ERECTOR_SPINAE: { en: "Spinal erectors", ru: "Разгибатели спины" },
  FOREARM_EXTENSORS: { en: "Forearm extensors", ru: "Предплечье · разгибатели" },
  FOREARM_FLEXORS: { en: "Forearm flexors", ru: "Предплечье · сгибатели" },
  GLUTEUS_MAXIMUS: { en: "Gluteus maximus", ru: "Большая ягодичная мышца" },
  GLUTEUS_MEDIUS: { en: "Gluteus medius", ru: "Средняя ягодичная мышца" },
  GRACILIS: { en: "Gracilis", ru: "Тонкая мышца" },
  ILIOPSOAS: { en: "Iliopsoas", ru: "Подвздошно-поясничная мышца" },
  PECTINEUS: { en: "Pectineus", ru: "Гребенчатая мышца" },
  QUADRICEPS_RECTUS_FEMORIS: { en: "Rectus femoris", ru: "Прямая мышца бедра" },
  QUADRICEPS_VASTUS_INTERMEDIUS: { en: "Vastus intermedius", ru: "Промежуточная широкая мышца бедра" },
  QUADRICEPS_VASTUS_LATERALIS: { en: "Vastus lateralis", ru: "Латеральная широкая мышца бедра" },
  QUADRICEPS_VASTUS_MEDIALIS: { en: "Vastus medialis", ru: "Медиальная широкая мышца бедра" },
  SARTORIUS: { en: "Sartorius", ru: "Портняжная мышца" },
  SEMIMEMBRANOSUS: { en: "Semimembranosus", ru: "Полуперепончатая мышца" },
  SEMITENDINOSUS: { en: "Semitendinosus", ru: "Полусухожильная мышца" },
  SHOULDERS_FRONT_PART: { en: "Front deltoids", ru: "Дельты · передний пучок" },
  SHOULDERS_MIDDLE_PART: { en: "Side deltoids", ru: "Дельты · средний пучок" },
  SHOULDERS_REAR_PART: { en: "Rear deltoids", ru: "Дельты · задний пучок" },
  TRICEPS_LATERAL_HEAD: { en: "Triceps · lateral head", ru: "Трицепс · латеральная головка" },
  TRICEPS_LONG_HEAD: { en: "Triceps · long head", ru: "Трицепс · длинная головка" },
  TRICEPS_MEDIAL_HEAD: { en: "Triceps · medial head", ru: "Трицепс · медиальная головка" },
};

export function labelFor(
  map: LabelMap,
  key: string,
  locale: Locale
): string {
  return map[key]?.[locale] ?? map[key]?.en ?? key.replace(/_/g, " ").toLowerCase();
}
