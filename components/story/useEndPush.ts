"use client";

import { useEffect, useRef } from "react";
import { leave } from "@/components/story/motion";

// Calls `onPush` once the Visitor pushes on past the end of the page: a wheel,
// a swipe up or the arrow/page keys while the page is already at its very
// bottom, adding up to `leave.endPushPx`. Merely reaching the bottom does
// nothing (the contact form is down there). It does nothing while a dialog is
// open or the focus is in a form field. The cleanup removes every listener.
export function useEndPush(enabled: boolean, onPush: () => void) {
  // Ref: the latest onPush, so the listeners below are not rebuilt on every render.
  const pushRef = useRef(onPush);
  useEffect(() => {
    pushRef.current = onPush;
  }, [onPush]);

  useEffect(() => {
    if (!enabled) return;
    let pushed = 0;
    let last = 0;
    let touchY: number | null = null;

    const atEnd = () =>
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const inField = () => {
      const active = document.activeElement;
      return (
        active instanceof HTMLElement &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName) || active.isContentEditable)
      );
    };
    const add = (amount: number) => {
      if (!atEnd() || inField() || document.querySelector("dialog[open]")) {
        pushed = 0;
        return;
      }
      const now = Date.now();
      if (now - last > leave.endPushIdleMs) pushed = 0;
      last = now;
      pushed += amount;
      if (pushed >= leave.endPushPx) {
        pushed = 0;
        pushRef.current();
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (event.deltaY > 0) add(event.deltaY);
      else pushed = 0;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown" || event.key === "PageDown") add(leave.endPushPx / 3);
    };
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY;
      if (touchY === null || y === undefined) return;
      const up = touchY - y;
      touchY = y;
      if (up > 0) add(up);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [enabled]);
}
