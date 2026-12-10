"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/components/story/gsap-setup";

// The one place that locks and unlocks the page scroll of the story.
// While `locked` is true, <html> gets `overflow: hidden` (no wheel, no touch, no
// arrow keys, no Space, no scrollbar). The cleanup gives the old value back
// whenever the lock ends or the component goes away, so it can never stay stuck,
// and it is safe in Strict Mode (lock, cleanup, lock again). The page keeps room
// for the scrollbar (`scrollbar-gutter: stable` in globals.css), so the width does
// not change when the lock ends and the page does not jump.
// When the lock ends, ScrollTrigger measures the page once more.
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [locked]);

  // Ref: remembers whether the page was locked the last time. A page that was
  // never locked (reduced motion, or opened half way down) needs no refresh.
  const wasLocked = useRef(false);
  useEffect(() => {
    if (wasLocked.current && !locked) ScrollTrigger.refresh();
    wasLocked.current = locked;
  }, [locked]);
}
