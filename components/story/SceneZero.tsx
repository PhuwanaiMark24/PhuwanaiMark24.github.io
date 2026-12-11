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
  doorAway,
  doorJambs,
  doorPhoto,
  doorRightJamb,
  duration,
  eyes,
  eyesBlurPx,
  lightAt,
  lidTravelFull,
  loaderTimeoutMs,
  swingAt,
  wakeStart,
} from "@/components/story/motion";
import {
  doorCaption,
  doorImageAlt,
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
  // Called when the wake-up has ended (the door and eyelids are gone).
  onWakeEnd: () => void;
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
  onWakeEnd,
}: SceneZeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLParagraphElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const doorWrapRef = useRef<HTMLDivElement>(null);
  const doorRef = useRef<HTMLDivElement>(null);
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
  // doorFailed: the door photo did not load, so a plain dark wood colour is used.
  const [doorFailed, setDoorFailed] = useState(false);
  // Makes sure "done" runs only once, whichever of load, error or timeout wins.
  const doneRef = useRef(false);
  // The latest onWakeEnd, kept in a ref so the wake-up effect does not restart
  // when the parent re-renders (the parent passes a new function every time).
  const wakeEndRef = useRef(onWakeEnd);
  useEffect(() => {
    wakeEndRef.current = onWakeEnd;
  }, [onWakeEnd]);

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
      const wake = gsap.timeline({
        onComplete: () => {
          setEyesDone(true);
          wakeEndRef.current();
        },
      });
      const hingeTurn = (degrees: number) => doorAway * degrees;
      // The door appears, shakes a little, then it opens a crack (slow)...
      wake.to(
        doorWrapRef.current,
        { opacity: 1, duration: door.appearDuration },
        door.appearAt,
      );
      // The light behind the door is switched on (full, at once) when the door
      // is fully shown, so it cannot leak while the door fades in.
      wake.to(lightRef.current, { opacity: 1, duration: 0 }, lightAt);
      // The rattle: a few pixels to one side and back, `shakeRepeats` times.
      wake.to(
        doorRef.current,
        {
          x: door.shakePx,
          duration: door.shakeDuration / (door.shakeRepeats + 1),
          ease: "none",
          yoyo: true,
          repeat: door.shakeRepeats,
        },
        door.shakeAt,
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
      // Door and light fade out as the wake-up starts.
      wake.to(
        [lightRef.current, doorWrapRef.current],
        { opacity: 0, duration: door.fadeDuration },
        wakeStart,
      );
      // The door subtitle belongs to the door only: it goes away with the door,
      // before the eyes open (autoAlpha also hides it from screen readers).
      wake.to(
        captionBoxRef.current,
        { autoAlpha: 0, duration: door.fadeDuration },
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
      {!reducedMotion && !eyesDone && (
        <div
          ref={lightRef}
          data-door-light
          className="pointer-events-none absolute inset-0 z-10 bg-paper"
          style={{ opacity: 0 }}
        />
      )}

      {/* The door, from a photo. It is on the page (invisible) from the start,
          so the photo loads while the loader is shown. The box is as wide as the
          screen and much taller (the photo is taller than a 16:9 screen), centred
          up and down, so when the free edge shrinks in perspective the photo
          still reaches past the top and bottom of the screen. Inside, the same photo is used twice: the
          still jambs (left and right) and the door, which turns around the
          hinge. Where the door was, the cream light shows. */}
      {!reducedMotion && !eyesDone && (
        <div
          ref={doorWrapRef}
          data-door
          aria-hidden={!opened}
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
          style={{ opacity: 0 }}
        >
          <div
            data-door-box
            className="absolute left-0 top-1/2 aspect-door min-h-door w-full -translate-y-1/2"
          >
            {/* Depth (perspective) for the turning door. Flip: for a left hinge
                the picture is mirrored (the photo has the hinge on the right). */}
            <div
              className="absolute inset-0 perspective-door"
              style={{ transform: door.hinge === "left" ? "scaleX(-1)" : undefined }}
            >
              <div
                data-door-frame
                className="absolute inset-0 bg-wood-dark"
                style={{
                  clipPath: `polygon(0 0, ${doorJambs.left}% 0, ${doorJambs.left}% 100%, ${doorJambs.right}% 100%, ${doorJambs.right}% 0, 100% 0, 100% 100%, 0 100%)`,
                }}
              >
                {!doorFailed && (
                  <Image
                    src="/story/door-tall.webp"
                    alt=""
                    fill
                    sizes="100vw"
                    loading="eager"
                    onError={() => setDoorFailed(true)}
                    className="object-cover"
                  />
                )}
              </div>
              <div
                ref={doorRef}
                data-door-leaf
                className="absolute inset-0 bg-wood-dark"
                style={{
                  clipPath: `inset(0 ${doorRightJamb}% 0 ${doorPhoto.doorLeft}%)`,
                  transformOrigin: `${doorPhoto.hingeAt}% 50%`,
                }}
              >
                {!doorFailed && (
                  <Image
                    src="/story/door-tall.webp"
                    alt={doorImageAlt}
                    fill
                    sizes="100vw"
                    loading="eager"
                    onError={() => setDoorFailed(true)}
                    className="object-cover"
                  />
                )}
                {/* Black layer: the door gets darker as it opens. */}
                <div
                  ref={shadeRef}
                  data-shade
                  className="absolute inset-0 bg-void"
                  style={{ opacity: 0 }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtitle for the door sound (not with reduced motion: there is no door
          to hear opening). Screen readers get the whole sentence at
          once (sr-only); the typed copy is hidden from them. The invisible
          copy keeps the box the same size while the letters appear. */}
      {opened && !reducedMotion && (
        <div
          ref={captionBoxRef}
          data-door-caption
          className="absolute bottom-12 left-1/2 z-20 grid -translate-x-1/2 rounded-sm bg-void/80 px-6 py-2 font-typewriter text-body text-paper opacity-0 shadow-paper"
        >
          <span className="sr-only">{doorCaption}</span>
          <span aria-hidden="true" className="invisible col-start-1 row-start-1">
            {doorCaption}
          </span>
          <span
            ref={captionRef}
            aria-hidden="true"
            className="col-start-1 row-start-1 text-center"
          />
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
