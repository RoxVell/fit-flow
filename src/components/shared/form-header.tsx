import { ArrowLeft, Check } from "lucide-react";
import { useT } from "@/lib/i18n/use-t";

interface FormHeaderProps {
  title: string;
  iconsOnly?: boolean;
  saveLabel: string;
  disabled: boolean;
  onSave: () => void;
  onBack: () => void;
}

export function FormHeader({ title, saveLabel, disabled, onSave, onBack, iconsOnly = false }: FormHeaderProps) {
  const t = useT();
  return (
    <div className="grid min-h-13 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b bg-card/90 px-2 pt-[env(safe-area-inset-top)] backdrop-blur">
      <button
        type="button"
        onClick={onBack}
        aria-label={t.programs.back}
        className="flex h-10 min-w-10 items-center justify-center gap-1 justify-self-start text-sm text-muted-foreground transition-colors active:text-foreground"
      >
        <ArrowLeft className="size-5 shrink-0" />
        {!iconsOnly && <span className="max-[405px]:hidden">{t.programs.back}</span>}
      </button>
      <h1 className="text-center text-base font-semibold max-[380px]:text-sm">{title}</h1>
      <button
        type="button"
        onClick={onSave}
        aria-label={saveLabel}
        disabled={disabled}
        className="flex h-10 min-w-10 items-center justify-center gap-1 justify-self-end text-sm font-semibold text-brand disabled:text-muted-foreground/50"
      >
        <Check className="size-5 shrink-0" />
        {!iconsOnly && <span className="max-[405px]:hidden">{saveLabel}</span>}
      </button>
    </div>
  );
}
