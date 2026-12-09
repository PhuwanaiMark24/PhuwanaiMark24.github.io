"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Circle } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import {
  blurMinWidth,
  blurSteps,
  captionDelay,
  captionType,
  duration,
  eyes,
  eyesBlurPx,
  lidTravelFull,
  loaderTimeoutMs,
  stitchCreep,
  stitchCreepTo,
} from "@/components/story/motion";
import {
  doorCaption,
  loaderImageAlt,
  loaderQuote,
  openDoorLabel,
} from "@/content/story";

const stitchCount = 30;

// A row of dashes. Drawn twice: dim underneath, bright on top (the fill).
function Stitches({ className }: { className: string }) {
  return (
    <div className="flex h-stitch-h w-stitch-w justify-between">
      {Array.from({ length: stitchCount }, (_, i) => (
        <span key={i} className={`h-stitch-h w-2 ${className}`} />
      ))}
    </div>
  );
}

type SceneZeroProps = {
  reducedMotion: boolean;
  // true after the Visitor pressed "Open the door".
  opened: boolean;
  onOpen: () => void;
  // Called when the image failed or was too slow, so the page can unlock.
  onRelease: () => void;
};

// Scene 0: the loader. Shows quote 1, a stitch line that fills while the room
// image loads, and the "Open the door" button. With reduced motion it shows the
// room and the quote on a paper card instead (no button, nothing moves).
export default function SceneZero({
  reducedMotion,
  opened,
  onOpen,
  onRelease,
}: SceneZeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLParagraphElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const upperLidRef = useRef<HTMLDivElement>(null);
  const lowerLidRef = useRef<HTMLDivElement>(null);
  const captionBoxRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLSpanElement>(null);

  // loaded: the image arrived. ready: the button may be shown.
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  // loaderGone: the loader finished fading after the door opened.
  // eyesDone: the eyelids finished opening, so they are removed from the page.
  const [loaderGone, setLoaderGone] = useState(false);
  const [eyesDone, setEyesDone] = useState(false);
  // Makes sure "done" runs only once, whichever of load, error or timeout wins.
  const doneRef = useRef(false);

  // The loader stays on screen until it has faded out after the door opened.
  const showLoader = !reducedMotion && !loaderGone;

  // The image finished one way or another. ok=false means it failed or timed
  // out: show the button at once and let the page scroll.
  function finish(ok: boolean) {
    if (doneRef.current) return;
    doneRef.current = true;
    if (ok) {
      setLoaded(true);
    } else {
      setReady(true);
      onRelease();
    }
  }

  // Wait for the image. Three ways to finish: onLoad / onError (props on
  // the image), the image already being complete (it came from the cache before
  // React could listen), and a timeout.
  useEffect(() => {
    if (!showLoader) return;
    const img = imgRef.current;
    if (img?.complete) finish(img.naturalWidth > 0);
    const timer = setTimeout(() => finish(false), loaderTimeoutMs);
    return () => clearTimeout(timer);
    // finish only uses refs and setters, so it is safe to run this once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLoader]);

  // Quote fades in and the stitch line creeps forward while we wait.
  useEffect(() => {
    if (!showLoader) return;
    const ctx = gsap.context(() => {
      gsap.from(quoteRef.current, { opacity: 0, duration: duration.slow });
      gsap.to(fillRef.current, {
        clipPath: `inset(0 ${(1 - stitchCreepTo) * 100}% 0 0)`,
        duration: stitchCreep,
        ease: "power1.out",
      });
    }, rootRef);
    return () => ctx.revert();
  }, [showLoader]);

  // The image arrived: finish the line, then show the button.
  useEffect(() => {
    if (!loaded) return;
    const ctx = gsap.context(() => {
      gsap.to(fillRef.current, {
        clipPath: "inset(0 0% 0 0)",
        duration: duration.base,
        overwrite: true,
        onComplete: () => setReady(true),
      });
    }, rootRef);
    return () => ctx.revert();
  }, [loaded]);

  // The door opened: fade the loader, then the character wakes up (see `eyes`
  // in motion.ts): the lids rise half way, sink, blink and open fully while the
  // room goes from very blurry to sharp. The subtitle types in meanwhile.
  // Everything is in one gsap.context, so leaving the page at any moment
  // reverts it all, including the blur filter and will-change.
  useEffect(() => {
    if (!opened || reducedMotion) return;
    const narrow = !window.matchMedia(blurMinWidth).matches;
    const blurPx = narrow ? eyesBlurPx.narrow : eyesBlurPx.wide;
    const blurJumps = narrow ? blurSteps.narrow : blurSteps.wide;
    const ctx = gsap.context(() => {
      gsap.to(loaderRef.current, {
        opacity: 0,
        duration: duration.fast,
        onComplete: () => setLoaderGone(true),
      });

      // Blurry from the start. will-change is set only while this plays.
      gsap.set(imgRef.current, {
        filter: `blur(${blurPx}px)`,
        willChange: "filter",
      });

      // One timeline for the whole wake-up. Its end removes the eyelids.
      const wake = gsap.timeline({ onComplete: () => setEyesDone(true) });
      // Moves both lids to `openness`: the upper one up, the lower one down.
      const moveLids = (
        step: { at: number; duration: number; openness: number },
        ease: string,
      ) => {
        const travel = step.openness * lidTravelFull;
        wake.to(
          upperLidRef.current,
          { yPercent: 0 - travel, duration: step.duration, ease },
          step.at,
        );
        wake.to(
          lowerLidRef.current,
          { yPercent: travel, duration: step.duration, ease },
          step.at,
        );
      };
      moveLids(eyes.wake, "power2.out");
      moveLids(eyes.droop, "power1.inOut");
      moveLids(eyes.blink, "power2.in");
      moveLids(eyes.reopen, "power2.out");
      moveLids(eyes.full, "power2.inOut");
      // Blur to sharp while the eyes open fully, in jumps (cheaper to draw).
      wake.to(
        imgRef.current,
        {
          filter: "blur(0px)",
          duration: eyes.full.duration,
          ease: `steps(${blurJumps})`,
          clearProps: "filter,willChange", // leave nothing inline behind
        },
        eyes.full.at,
      );

      gsap.to(captionBoxRef.current, {
        opacity: 1,
        duration: duration.fast,
        delay: captionDelay,
      });
      // Typewriter: a counter runs from 0 to the text length, and each update
      // writes that many letters into the span.
      const typed = { letters: 0 };
      gsap.to(typed, {
        letters: doorCaption.length,
        duration: captionType,
        delay: captionDelay,
        ease: "none",
        onUpdate: () => {
          if (captionRef.current) {
            captionRef.current.textContent = doorCaption.slice(
              0,
              Math.round(typed.letters),
            );
          }
        },
      });
    }, rootRef);
    return () => ctx.revert();
  }, [opened, reducedMotion]);

  // The button pops in once.
  useEffect(() => {
    if (!ready || !buttonRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(buttonRef.current, {
        opacity: 0,
        scale: 0.9,
        duration: duration.base,
        ease: "back.out(1.7)",
      });
    }, rootRef);
    return () => ctx.revert();
  }, [ready]);

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-void"
    >
      {/* The room. Loaded right away but kept invisible until the door opens. */}
      <Image
        ref={imgRef}
        src="/story/rooms/room-1-morning.webp"
        alt={loaderImageAlt}
        fill
        sizes="100vw"
        loading="eager"
        onLoad={() => finish(true)}
        onError={() => finish(false)}
        className={`object-cover ${opened || reducedMotion ? "opacity-100" : "opacity-0"}`}
      />

      {showLoader && (
        <div
          ref={loaderRef}
          className="relative z-20 flex w-full max-w-page flex-col items-center px-6"
        >
          <p
            ref={quoteRef}
            className="text-balance text-center font-display text-quote italic text-paper"
          >
            {loaderQuote}
          </p>
          {/* Decorative: the button is what the Visitor acts on. */}
          <div aria-hidden="true" className="relative mt-12">
            <Stitches className="bg-paper/25" />
            <div
              ref={fillRef}
              className="absolute inset-0"
              style={{ clipPath: "inset(0 100% 0 0)" }}
            >
              <Stitches className="bg-paper/90" />
            </div>
          </div>
          {/* Fixed height, so the page does not jump when the button appears. */}
          <div className="mt-8 h-door-h w-door-w">
            {ready && (
              <button
                ref={buttonRef}
                type="button"
                onClick={onOpen}
                className="flex h-door-h w-door-w items-center gap-2 rounded-full bg-paper pl-6 font-display text-h3 text-ink shadow-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Circle size={16} aria-hidden="true" />
                {openDoorLabel}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Eyelids: two dark panels, each ending in a wide ellipse. They start
          closed (no GSAP needed), open when the door opens, and are removed
          afterwards. They never take clicks. */}
      {opened && !reducedMotion && !eyesDone && (
        <>
          <div
            ref={upperLidRef}
            data-eyelid="upper"
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-void"
          >
            <div className="absolute left-0 top-full h-1/2 w-full -translate-y-1/2 scale-x-120 rounded-ellipse bg-void" />
          </div>
          <div
            ref={lowerLidRef}
            data-eyelid="lower"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-void"
          >
            <div className="absolute bottom-full left-0 h-1/2 w-full translate-y-1/2 scale-x-120 rounded-ellipse bg-void" />
          </div>
        </>
      )}

      {/* Subtitle for the door sound. Screen readers get the whole sentence at
          once (sr-only); the typed copy is hidden from them. The invisible
          copy keeps the box the same size while the letters appear. */}
      {(opened || reducedMotion) && (
        <div
          ref={captionBoxRef}
          className={`absolute bottom-12 left-1/2 z-10 grid -translate-x-1/2 rounded-sm bg-void/80 px-6 py-2 font-typewriter text-body text-paper shadow-paper ${reducedMotion ? "opacity-100" : "opacity-0"}`}
        >
          <span className="sr-only">{doorCaption}</span>
          <span aria-hidden="true" className="invisible col-start-1 row-start-1">
            {doorCaption}
          </span>
          <span
            ref={captionRef}
            aria-hidden="true"
            className="col-start-1 row-start-1 text-center"
          >
            {reducedMotion ? doorCaption : ""}
          </span>
        </div>
      )}

      {reducedMotion && (
        <p className="tilt-left relative max-w-prose rounded-sm bg-paper p-6 text-center font-display text-h1 italic text-ink shadow-paper">
          {loaderQuote}
        </p>
      )}
    </div>
  );
}
