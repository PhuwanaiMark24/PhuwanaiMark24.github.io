"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "@/components/story/gsap-setup";
import {
  blurMinWidth,
  blurSteps,
  captionDelay,
  captionType,
  buttonPulse,
  door,
  duration,
  eyes,
  eyesBlurPx,
  hingeSign,
  lidTravelFull,
  loaderTimeoutMs,
  swingAt,
  wakeStart,
} from "@/components/story/motion";
import {
  doorCaption,
  loaderImageAlt,
  loaderQuote,
  openDoorLabel,
} from "@/content/story";

type SceneZeroProps = {
  reducedMotion: boolean;
  // true after the Visitor pressed "Open the door".
  opened: boolean;
  onOpen: () => void;
  // Called when the image failed or was too slow, so the page can unlock.
  onRelease: () => void;
};

// Scene 0: the loader. Shows quote 1 while the room image loads, then a plain
// blinking "Open the door" text. Pressing it fades the loader, then the page
// shows a wooden door that creaks open and swings wide on cream light, and the
// light fades into the sleepy wake-up. With reduced motion it shows the room and the quote on a
// paper card instead (no button, nothing moves).
export default function SceneZero({
  reducedMotion,
  opened,
  onOpen,
  onRelease,
}: SceneZeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLParagraphElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const doorWrapRef = useRef<HTMLDivElement>(null);
  const doorRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const upperLidRef = useRef<HTMLDivElement>(null);
  const lowerLidRef = useRef<HTMLDivElement>(null);
  const captionBoxRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLSpanElement>(null);

  // ready: the image arrived (or failed), so the button may be shown.
  const [ready, setReady] = useState(false);
  // loaderGone: the loader finished fading after the door opened.
  // eyesDone: the wake-up ended, so the eyelids, door and light are removed.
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
    setReady(true);
    if (!ok) onRelease();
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

  // The quote fades in while we wait.
  useEffect(() => {
    if (!showLoader) return;
    const ctx = gsap.context(() => {
      gsap.from(quoteRef.current, { opacity: 0, duration: duration.slow });
    }, rootRef);
    return () => ctx.revert();
  }, [showLoader]);

  // The door opened: fade the loader, show the door and open it (a slow crack,
  // a pause, a fast swing) on growing light, then fade door and light while the
  // character wakes up (see `eyes` in
  // motion.ts): the lids rise half way, sink, blink and open fully while the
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

      // One timeline for the door, the light and the wake-up. Its end removes the
      // eyelids, the door and the light.
      const wake = gsap.timeline({ onComplete: () => setEyesDone(true) });
      const hingeTurn = (degrees: number) => hingeSign * degrees;
      // The door appears, the knob turns, then it opens a crack (slow)...
      wake.to(
        doorWrapRef.current,
        { opacity: 1, duration: door.appearDuration },
        door.appearAt,
      );
      wake.to(
        knobRef.current,
        { rotation: door.knobDegrees, duration: door.knobDuration },
        door.knobAt,
      );
      wake.to(
        doorRef.current,
        {
          rotationY: hingeTurn(door.ajarDegrees),
          duration: door.ajarDuration,
          ease: "power1.in",
        },
        door.ajarAt,
      );
      wake.to(
        shadeRef.current,
        { opacity: door.ajarShade, duration: door.ajarDuration },
        door.ajarAt,
      );
      wake.to(
        lightRef.current,
        { opacity: door.ajarLight, duration: door.ajarDuration },
        door.ajarAt,
      );
      // ...a short pause, then it swings wide (fast) and the light floods in.
      wake.to(
        doorRef.current,
        {
          rotationY: hingeTurn(door.swingDegrees),
          duration: door.swingDuration,
          ease: "power2.in",
        },
        swingAt,
      );
      wake.to(
        shadeRef.current,
        { opacity: door.swingShade, duration: door.swingDuration },
        swingAt,
      );
      wake.to(
        lightRef.current,
        { opacity: 1, duration: door.swingDuration },
        swingAt,
      );
      // Door and light fade out as the wake-up starts.
      wake.to(
        [lightRef.current, doorWrapRef.current],
        { opacity: 0, duration: door.fadeDuration },
        wakeStart,
      );

      // Moves both lids to `openness`: the upper one up, the lower one down.
      const moveLids = (
        step: { at: number; duration: number; openness: number },
        ease: string,
      ) => {
        const travel = step.openness * lidTravelFull;
        wake.to(
          upperLidRef.current,
          { yPercent: 0 - travel, duration: step.duration, ease },
          wakeStart + step.at,
        );
        wake.to(
          lowerLidRef.current,
          { yPercent: travel, duration: step.duration, ease },
          wakeStart + step.at,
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
        wakeStart + eyes.full.at,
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

  // The button fades in and out slowly until it is pressed. Once pressed
  // (opened), the blinking stops. Reduced motion never shows the button.
  useEffect(() => {
    if (!ready || opened || !buttonRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(buttonRef.current, {
        opacity: buttonPulse.low,
        duration: buttonPulse.seconds,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
    }, rootRef);
    return () => ctx.revert();
  }, [ready, opened]);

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
          {/* The text is reserved (invisible) before the button appears, so the
              page does not jump. No frame: only the text, so the focus ring
              must be easy to see. */}
          <div className="mt-12 grid">
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 font-display text-h1 italic"
            >
              {openDoorLabel}
            </span>
            {ready && (
              <button
                ref={buttonRef}
                type="button"
                onClick={onOpen}
                className="col-start-1 row-start-1 rounded-sm font-display text-h1 italic text-paper focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-paper"
              >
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

      {/* Cream light behind the door. It starts invisible and grows as the door
          opens. It never takes clicks. */}
      {opened && !reducedMotion && !eyesDone && (
        <>
          <div
            ref={lightRef}
            data-door-light
            className="pointer-events-none absolute inset-0 z-10 bg-paper"
            style={{ opacity: 0 }}
          />
          {/* The door. The wrapper gives the 3D depth (perspective); the door
              inside turns around its hinge edge. */}
          <div
            ref={doorWrapRef}
            data-door
            className="pointer-events-none absolute inset-0 z-10 perspective-door"
            style={{ opacity: 0 }}
          >
            <div
              ref={doorRef}
              className="absolute inset-0 bg-wood"
              style={{ transformOrigin: `${door.hinge} center` }}
            >
              {/* Two rows of two raised panels: a dark frame with the wood
                  colour inside. */}
              <div className="absolute inset-16 grid grid-cols-2 grid-rows-2 gap-8">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="bg-wood-dark p-4">
                    <div className="h-full w-full bg-wood" />
                  </div>
                ))}
              </div>
              {/* Three brass hinges on the hinge side. */}
              {[4, 24, 52].map((top) => (
                <div
                  key={top}
                  data-hinge
                  className={`absolute h-12 w-4 bg-brass ${door.hinge === "right" ? "right-0" : "left-0"}`}
                  style={{ top: `${top}%` }}
                />
              ))}
              {/* The round brass knob on the free edge, halfway down. */}
              <div
                ref={knobRef}
                data-knob
                className={`absolute top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-brass shadow-paper ${door.hinge === "right" ? "left-8" : "right-8"}`}
                           >
                {/* A small mark, so the turning of the knob can be seen. */}
                <div className="absolute left-2 top-1/2 h-1 w-4 -translate-y-1/2 bg-wood-dark" />
              </div>
              {/* Black layer: the door gets darker as it opens. */}
              <div
                ref={shadeRef}
                data-shade
                className="absolute inset-0 bg-void"
                style={{ opacity: 0 }}
              />
            </div>
          </div>
        </>
      )}

      {/* Subtitle for the door sound. Screen readers get the whole sentence at
          once (sr-only); the typed copy is hidden from them. The invisible
          copy keeps the box the same size while the letters appear. */}
      {(opened || reducedMotion) && (
        <div
          ref={captionBoxRef}
          className={`absolute bottom-12 left-1/2 z-20 grid -translate-x-1/2 rounded-sm bg-void/80 px-6 py-2 font-typewriter text-body text-paper shadow-paper ${reducedMotion ? "opacity-100" : "opacity-0"}`}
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
