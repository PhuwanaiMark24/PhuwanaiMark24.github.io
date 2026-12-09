"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Circle } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import {
  duration,
  loaderTimeoutMs,
  stitchCreep,
  stitchCreepTo,
} from "@/components/story/motion";
import { loaderImageAlt, loaderQuote, openDoorLabel } from "@/content/story";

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

  // loaded: the image arrived. ready: the button may be shown.
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  // Makes sure "done" runs only once, whichever of load, error or timeout wins.
  const doneRef = useRef(false);

  const showLoader = !reducedMotion && !opened;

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
        <div className="relative flex w-full max-w-page flex-col items-center px-6">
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

      {reducedMotion && (
        <p className="tilt-left relative max-w-prose rounded-sm bg-paper p-6 text-center font-display text-h1 italic text-ink shadow-paper">
          {loaderQuote}
        </p>
      )}
    </div>
  );
}
