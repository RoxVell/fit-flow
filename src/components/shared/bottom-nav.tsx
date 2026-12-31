"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Dumbbell,
  Library,
  BarChart3,
  Settings,
} from "lucide-react";
import { useWorkoutDraft } from "@/lib/hooks/use-data";
import { useT } from "@/lib/i18n/use-t";

export function BottomNav() {
  const pathname = usePathname();
  const draft = useWorkoutDraft();
  const t = useT();
  const showWorkoutDot = draft?.activeWorkoutId != null;

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/workout", label: t.nav.workout, icon: Dumbbell },
    { href: "/programs/library", label: t.nav.programs, icon: Library },
    { href: "/progress", label: t.nav.progress, icon: BarChart3 },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  return (
    <nav className="z-50 w-full shrink-0 border-t bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid h-16 grid-cols-5 items-center gap-1 px-1">
        {navItems.map((item) => {
          const isActive = pathname.split("/")[1] === item.href.split("/")[1];
          const Icon = item.icon;
          const isWorkout = item.href === "/workout";
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-col items-center gap-1 rounded-2xl py-2 text-[clamp(10px,3vw,12.75px)] leading-tight transition-colors",
                isActive
                  ? "bg-brand-soft font-bold text-brand"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate text-center">{item.label}</span>
              {isWorkout && showWorkoutDot && (
                <span
                  aria-hidden="true"
                  data-testid="workout-indicator"
                  className="absolute top-1 right-[20%] size-1.5 rounded-full bg-success"
                />
              )}
              {isWorkout && showWorkoutDot && (
                <span className="sr-only">{t.nav.activeSession}</span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
