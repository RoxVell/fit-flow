import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function SettingRow({ icon: Icon, label, children }: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-3 max-[380px]:gap-1.5 max-[380px]:px-2">
      <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium max-[380px]:gap-1.5 max-[380px]:text-xs">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand max-[380px]:size-6">
          <Icon className="size-4.5 max-[380px]:size-4" aria-hidden />
        </span>
        {label}
      </span>
      <div className="shrink-0 text-right text-xs text-muted-foreground tabular-nums max-[380px]:text-[11px]">
        {children}
      </div>
    </div>
  );
}
