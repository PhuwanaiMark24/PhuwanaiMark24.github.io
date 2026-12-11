"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import ChapterNav from "@/components/story/ChapterNav";
import LeaveOverlay from "@/components/story/LeaveOverlay";
import { chapters } from "@/components/story/chapters";
import { gsap, ScrollTrigger, setupGsap } from "@/components/story/gsap-setup";
import SceneFive from "@/components/story/SceneFive";
import SceneFour from "@/components/story/SceneFour";
import SceneOne from "@/components/story/SceneOne";
import SceneSix from "@/components/story/SceneSix";
import SceneThree from "@/components/story/SceneThree";
import SceneTwo from "@/components/story/SceneTwo";
import SceneZero from "@/components/story/SceneZero";
import ScrollNudge from "@/components/story/ScrollNudge";
import { scrollLockFailSafeSeconds, wakeTotalSeconds } from "@/components/story/motion";
import { markLeft, reloadPage, takeLeft } from "@/components/story/returning";
import { useEndPush } from "@/components/story/useEndPush";
import { useScrollLock } from "@/components/story/useScrollLock";
import { site } from "@/content/site";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

// Tells React how to read and watch the browser's "reduce motion" setting.
// These run in the browser only. The server always uses `false` (see below).
function subscribe(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
function getSnapshot() {
  return window.matchMedia(reducedMotionQuery).matches;
}
function getServerSnapshot() {
  return false;
}

// The story: scenes 0–6 stacked in scroll order. Owns two things scenes
// need: `reducedMotion` (is the Visitor asking for less motion?) and
// `currentChapter` (which scene is on screen). Scenes are stubs for now.
export default function StoryShell() {
  // true when the Visitor's system asks for reduced motion. Re-renders when
  // they change the setting. While the server renders, it is false.
  const reducedMotion = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  // State: the number of the chapter on screen. When it changes, React
  // re-renders the parts that show it.
  const [currentChapter, setCurrentChapter] = useState(0);

  // opened: the Visitor pressed "Open the door". released: the loader gave up
  // waiting for the image. While the door is not open, and for the whole wake-up
  // after it, the page cannot be scrolled (no scrollbar). It is released when the
  // wake-up ends (awake), when the loader gave up, after a fail-safe timer, when
  // the page opens half way down, or when the Visitor presses "skip the tour".
  // Reduced motion never locks, and counts as opened.
  const [opened, setOpened] = useState(false);
  // awake: scene 0 finished its wake-up. The chapter tabs show up then, or
  // when the loader gave up (released), or with reduced motion.
  const [awake, setAwake] = useState(false);
  const [released, setReleased] = useState(false);
  const locked = !reducedMotion && !awake && !released;

  // Ref: a handle to the real <div> in the page. It does not trigger a
  // re-render when it changes. GSAP uses it to find only elements inside it.
  const rootRef = useRef<HTMLDivElement>(null);
  // Ref to the thin progress line at the top.
  const progressRef = useRef<HTMLDivElement>(null);

  // Effect: code that runs in the browser after the component is on screen.
  // The function it returns is the cleanup: React runs it before the effect
  // runs again and when the component is removed.
  // Lock the page scroll while `locked` (see useScrollLock).
  // State: is the Visitor leaving for the details page (the black and the
  // particles are playing)? Both ways out set it: the skip link and pushing on
  // past the end of scene 6. It is never set back: the page goes away.
  const [leaving, setLeaving] = useState(false);
  // One lock for both reasons, so the two never undo each other.
  useScrollLock(locked || leaving);
  // State: the lamp in scene 6 was pressed and the letter (the contact form) is
  // there. Only then does pushing on past the end leave the story.
  const [letterOpen, setLetterOpen] = useState(false);
  useEndPush(!locked && !leaving && letterOpen, () => setLeaving(true));

  // Fail-safe: if the wake-up never ends, unlock a little after it should have.
  // The timer is cleared when the door was not pressed, and on cleanup.
  useEffect(() => {
    if (!opened || reducedMotion) return;
    const timer = setTimeout(
      () => setReleased(true),
      (wakeTotalSeconds + scrollLockFailSafeSeconds) * 1000,
    );
    return () => clearTimeout(timer);
  }, [opened, reducedMotion]);

  // Ends the scroll lock for good (a plain function, so effects can call it).
  function release() {
    setReleased(true);
  }

  // The story always starts at the top, so the Visitor can reach the "Open the
  // door" button. The browser must not put an old scroll position back after a
  // reload or Back. This is only for the story page: the cleanup gives the old
  // setting back when the Visitor leaves (to /details, /privacy, ...).
  // An exception: a page that opens half way down (a restored position, or a
  // #hash in the address) is not locked, and is not moved to the top.
  // Coming back from the details page (Back button or its link) is NOT a restored
  // position: the browser or the router has put the old scroll place back (the
  // end of scene 6, say), and it must not be mistaken for a Visitor who opened
  // the page half way down. `markLeft` was written when the Visitor left; it is
  // read once per mount (a ref, so Strict Mode's second run sees the same answer).
  const cameBackRef = useRef<boolean | null>(null);
  useEffect(() => {
    const before = history.scrollRestoration;
    history.scrollRestoration = "manual";
    if (cameBackRef.current === null) cameBackRef.current = takeLeft();
    let frame = 0;
    if (cameBackRef.current) {
      // A fresh visit: no hash, the very top, locked, the door shut. The router
      // can put the old place back a moment after mount, so go to the top again
      // on the next two frames.
      if (window.location.hash !== "") {
        history.replaceState(history.state, "", window.location.pathname + window.location.search);
      }
      window.scrollTo(0, 0);
      frame = requestAnimationFrame(() => {
        window.scrollTo(0, 0);
        frame = requestAnimationFrame(() => window.scrollTo(0, 0));
      });
    } else if (window.scrollY > 0 || window.location.hash !== "") {
      // The scroll position is only known in the browser, after mount, so this
      // has to be read in an effect (reading it while rendering would not match
      // the server HTML).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      release();
    } else {
      window.scrollTo(0, 0);
    }
    return () => {
      cancelAnimationFrame(frame);
      history.scrollRestoration = before;
    };
  }, []);

  // A page shown again from the browser's back/forward cache still has its old
  // state (a lit lamp, an overlay). Start it again from scratch, from the top.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      markLeft();
      window.scrollTo(0, 0);
      reloadPage();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  useEffect(() => {
    setupGsap();

    // gsap.context() collects every trigger and animation made inside it,
    // so ctx.revert() can remove them all in one call. It only looks for
    // elements inside rootRef.
    const ctx = gsap.context(() => {
      // Progress line: stretch it as the Visitor scrolls the whole story.
      // It sets the style directly (no re-render, no tween), so it is also
      // used when motion is reduced.
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          if (progressRef.current) {
            // `scale` is x then y: stretch along x only.
            progressRef.current.style.setProperty("scale", `${self.progress} 1`);
          }
        },
      });

      chapters.forEach((chapter, index) => {
        // ScrollTrigger only watches the scroll here. It does not animate
        // anything, so it is also used when motion is reduced.
        ScrollTrigger.create({
          trigger: `#${chapter.id}`,
          start: "top center",
          end: "bottom center",
          onToggle: (self) => {
            if (self.isActive) setCurrentChapter(index);
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // A tab was chosen: scroll to its scene. With reduced motion the page jumps
  // at once instead of gliding.
  function handleSelect(index: number) {
    document.getElementById(chapters[index].id)?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <div
      ref={rootRef}
      data-reduced-motion={reducedMotion}
      data-current-chapter={currentChapter}
    >
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed left-0 top-0 z-10 h-1 w-full origin-left scale-x-0 bg-sticky-yellow"
      />
      {(reducedMotion || awake || released) && (
        <ChapterNav
          current={currentChapter}
          onSelect={handleSelect}
          slideIn={!reducedMotion}
        />
      )}
      <Link
        href="/details"
        onClick={(event) => {
          release();
          // A plain click plays the way out. A click with a modifier key (a new
          // tab, a new window) keeps the link's own behaviour.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          setLeaving(true);
        }}
        className="fixed bottom-4 left-8 z-30 rounded-sm bg-void/80 px-6 py-2 font-handwriting text-hand text-paper shadow-paper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        skip the tour →
      </Link>
      <ScrollNudge enabled={!locked} reducedMotion={reducedMotion} />
      {chapters.map((chapter) => {
        return (
          <section
            key={chapter.id}
            id={chapter.id}
            aria-label={chapter.name}
            // While the page is locked (the door is not open yet), only scene 0
            // can take focus. `overflow: hidden` stops the mouse wheel but not
            // the Tab key: Tab used to jump to the lamp in scene 6 and scroll
            // the page there, past the door.
            inert={(locked && chapter.id !== "scene-0") || leaving ? true : undefined}
            className={
              chapter.id === "scene-1" ||
              chapter.id === "scene-2" ||
              chapter.id === "scene-3" ||
              chapter.id === "scene-4" ||
              chapter.id === "scene-5" ||
              chapter.id === "scene-6"
                ? undefined // a tall scene: it has its own height
                : "flex min-h-screen items-center justify-center"
            }
          >
            {chapter.id === "scene-0" ? (
              <SceneZero
                reducedMotion={reducedMotion}
                opened={opened}
                onOpen={() => setOpened(true)}
                onRelease={() => setReleased(true)}
                onWakeEnd={() => setAwake(true)}
              />
            ) : chapter.id === "scene-1" ? (
              <SceneOne reducedMotion={reducedMotion} ownerName={site.name} />
            ) : chapter.id === "scene-2" ? (
              <SceneTwo reducedMotion={reducedMotion} />
            ) : chapter.id === "scene-3" ? (
              <SceneThree reducedMotion={reducedMotion} />
            ) : chapter.id === "scene-4" ? (
              <SceneFour reducedMotion={reducedMotion} />
            ) : chapter.id === "scene-5" ? (
              <SceneFive reducedMotion={reducedMotion} />
            ) : chapter.id === "scene-6" ? (
              <SceneSix reducedMotion={reducedMotion} onLetterOpen={setLetterOpen} />
            ) : (
              <h2 className="text-h1">
                {chapter.number} {chapter.name}
              </h2>
            )}
          </section>
        );
      })}
      {leaving && <LeaveOverlay reducedMotion={reducedMotion} />}
    </div>
  );
}
