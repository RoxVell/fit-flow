"use client";

import { useRef, useState } from "react";
import { m, useAnimationControls, useMotionValue, useTransform } from "framer-motion";
import { Trash2 } from "lucide-react";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

const DELETE_WIDTH = 72;

interface SwipeDeleteRowProps {
  children: React.ReactNode;
  onDelete: () => void;
  className?: string;
  deleteLabel?: string;
  keepStartVisible?: boolean;
}

export function SwipeDeleteRow({ children, onDelete, className, deleteLabel, keepStartVisible = false }: SwipeDeleteRowProps) {
  const t = useT();
  const open = useRef(false);
  const didDrag = useRef(false);
  const suppressClick = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const x = useMotionValue(0);
  const offset = useTransform(x, (value) => -value);
  const controls = useAnimationControls();
  const settle = (nextOpen: boolean) => {
    open.current = nextOpen;
    setRevealed(nextOpen);
    void controls.start({ x: nextOpen ? -DELETE_WIDTH : 0 });
  };

  return (
    <div data-revealed={revealed} className={cn("group/swipe relative overflow-hidden", className)}>
      <button
        type="button"
        onClick={onDelete}
        className="absolute inset-y-0 right-0 flex w-[72px] items-center justify-center bg-red-700 text-white opacity-0 group-data-[revealed=true]/swipe:opacity-100 focus-visible:z-10 focus-visible:opacity-100"
        aria-label={deleteLabel ?? t.progress.deleteSnapshot}
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <m.div
        style={{ x }}
        drag="x"
        dragConstraints={{ left: -DELETE_WIDTH, right: 0 }}
        dragElastic={0}
        dragMomentum={false}
        animate={controls}
        onClickCapture={(event) => {
          if (suppressClick.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onPointerDownCapture={() => {
          didDrag.current = false;
          suppressClick.current = open.current;
        }}
        onDragStart={() => {
          didDrag.current = true;
          suppressClick.current = true;
          setRevealed(true);
        }}
        onDragEnd={(_, { offset }) => {
          settle(open.current ? offset.x < DELETE_WIDTH / 2 : offset.x < -DELETE_WIDTH / 2);
        }}
        // Motion can also emit onTap for the pointerup that ends a drag.
        onTap={() => { if (!didDrag.current) settle(false); }}
        className="relative touch-pan-y overflow-hidden bg-card"
      >
        {keepStartVisible ? <m.div style={{ x: offset }}>{children}</m.div> : children}
      </m.div>
    </div>
  );
}
