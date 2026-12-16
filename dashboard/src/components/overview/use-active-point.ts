"use client";

import { useEffect, useRef, useState } from "react";

/** Tap-to-show for chart tooltips, which are otherwise hover-only. A touch on a point pins it; a touch outside `ref` clears it. */
export function useActivePoint() {
  const [active, setActive] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active === null) return;
    const clear = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setActive(null);
    document.addEventListener("pointerdown", clear);
    return () => document.removeEventListener("pointerdown", clear);
  }, [active]);
  return { active, ref, pin: (i: number) => (e: { pointerType: string }) => e.pointerType !== "mouse" && setActive(i) };
}
