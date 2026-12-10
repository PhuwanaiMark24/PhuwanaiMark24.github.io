"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/components/story/gsap-setup";
import { scrollNudge } from "@/components/story/motion";
import { scrollNudgeText } from "@/content/story";

type ScrollNudgeProps = {
  // false until the first scene has woken up (the page can scroll): no counting before.
  enabled: boolean;
  reducedMotion: boolean;
};

// Events that mean "the Visitor is here". Each one starts the count again and
// hides the nudge. They are passive: they never block scrolling.
const activityEvents = ["scroll", "wheel", "pointermove", "pointerdown", "keydown", "touchstart"] as const;

// A small round hint at the bottom centre: "Keep scrolling to follow the story".
// It shows when the Visitor has done nothing for two minutes. It is not shown (and
// the time is not counted) while the tab is hidden, while a <dialog> is open, or
// when the page is at its end. It never takes a click or the focus.
// React concepts: state (`shown`), refs, and effects with a cleanup.
export default function ScrollNudge({ enabled, reducedMotion }: ScrollNudgeProps) {
  // State: the idle time ran out and the nudge should be on screen.
  const [shown, setShown] = useState(false);
  const visible = enabled && shown;

  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  // The GSAP context of this component: made once, reverted when it goes away.
  const ctxRef = useRef<gsap.Context | null>(null);

  // The idle timer. Every activity event starts it again; the tab being hidden
  // stops it. The cleanup removes the timer and every listener.
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const atEnd = () =>
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const blocked = () =>
      document.visibilityState !== "visible" ||
      document.querySelector("dialog[open]") !== null ||
      atEnd();

    function arm() {
      clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = setTimeout(() => {
        // Not now (a dialog is open, or nothing is left to scroll to): count again.
        if (blocked()) arm();
        else setShown(true);
      }, scrollNudge.idleSeconds * 1000);
    }
    function onActivity() {
      setShown(false);
      arm();
    }
    function onVisibility() {
      if (document.visibilityState === "visible") {
        arm();
      } else {
        clearTimeout(timer);
        setShown(false);
      }
    }

    for (const name of activityEvents) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    arm();
    return () => {
      clearTimeout(timer);
      for (const name of activityEvents) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  // GSAP: the box starts hidden. The context lives as long as the component.
  useEffect(() => {
    if (reducedMotion) return;
    const box = boxRef.current!;
    const ctx = gsap.context(() => {
      gsap.set(box, { autoAlpha: 0 });
    }, rootRef);
    ctxRef.current = ctx;
    return () => {
      ctx.revert();
      ctxRef.current = null;
    };
  }, [reducedMotion]);

  // GSAP: fade in (and let the arrow bob) when it shows; fade out when it hides.
  useEffect(() => {
    const ctx = ctxRef.current;
    if (reducedMotion || !ctx) return;
    const box = boxRef.current!;
    const arrow = arrowRef.current!;
    ctx.add(() => {
      gsap.to(box, {
        autoAlpha: visible ? 1 : 0,
        duration: visible ? scrollNudge.fadeIn : scrollNudge.fadeOut,
        overwrite: true,
      });
      if (visible) {
        gsap.to(arrow, {
          y: scrollNudge.bobPx,
          duration: scrollNudge.bobSeconds,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
      }
    });
    return () => {
      // The bob stops and the arrow goes back to its place.
      gsap.killTweensOf(arrow);
      gsap.set(arrow, { y: 0 });
    };
  }, [visible, reducedMotion]);

  return (
    // The live region is always on the page, so a screen reader announces the
    // text when it appears. The picture is hidden from it (aria-hidden).
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-16 z-30 flex justify-center"
    >
      <span className="sr-only">{visible ? scrollNudgeText : ""}</span>
      {/* With reduced motion there is no tween: the box is shown or hidden by class. */}
      <div
        ref={boxRef}
        aria-hidden="true"
        data-scroll-nudge
        className={`flex flex-col items-center gap-2 ${reducedMotion && visible ? "visible" : "invisible"}`}
      >
        <p className="rounded-sm bg-void/80 px-4 py-2 text-caption text-paper">{scrollNudgeText}</p>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-paper text-ink shadow-paper">
          <span ref={arrowRef} className="flex">
            <ChevronDown size={24} aria-hidden="true" />
          </span>
        </span>
      </div>
    </div>
  );
}
