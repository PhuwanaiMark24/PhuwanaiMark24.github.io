"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import { deskCamera, deskEntrance, deskLayout } from "@/components/story/motion";
import { chapterLabel, comeCloserHint, deskImageAlt } from "@/content/story";

type SceneOneProps = {
  reducedMotion: boolean;
  // The Owner's name. It is the page's one <h1>, shown on the chapter card.
  ownerName: string;
};

const chapter = chapters[1];

// Scene 1: the desk. A tall "track" (300vh) holds a stage that sticks to the
// screen while the Visitor scrolls. Scrolling walks the camera toward the desk
// (the picture grows). The chapter card falls in, then "come closer" and an
// arrow fade in. With reduced motion: the still desk with everything visible.
export default function SceneOne({ reducedMotion, ownerName }: SceneOneProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const hintsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    // The shell registers ScrollTrigger too, but a child effect runs first.
    setupGsap();
    const ctx = gsap.context(() => {
      // The camera: scrubbed, so it moves exactly as far as the Visitor scrolls.
      gsap.to(cameraRef.current, {
        scale: deskCamera.scale,
        transformOrigin: `${deskCamera.originX}% ${deskCamera.originY}%`,
        ease: "none",
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: deskCamera.scrub,
        },
      });

      // The hint and the arrow fade out while the camera starts to move: at
      // 30% of the scroll they are gone, before the zoom pushes the hint off
      // the screen. They sit in their own wrapper, so this does not fight the
      // entrance fade-in of each one.
      gsap.to(hintsRef.current, {
        opacity: 0,
        // 0 until the scroll starts, 1 (fully faded) at hintFadeEnd.
        ease: (progress: number) => Math.min(1, progress / deskCamera.hintFadeEnd),
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: deskCamera.scrub,
        },
      });

      // The entrance: plays once, when the scene comes into view.
      const enter = {
        trigger: trackRef.current,
        start: deskEntrance.start,
        once: true,
      };
      gsap.from(cardRef.current, {
        y: -deskEntrance.fall,
        opacity: 0,
        duration: deskEntrance.cardDuration,
        ease: "power2.out",
        scrollTrigger: enter,
      });
      gsap.from(tapeRef.current, {
        opacity: 0,
        duration: deskEntrance.tapeDuration,
        delay: deskEntrance.cardDuration,
        scrollTrigger: enter,
      });
      gsap.from(hintRef.current, {
        opacity: 0,
        duration: deskEntrance.tapeDuration,
        delay: deskEntrance.hintDelay,
        scrollTrigger: enter,
      });
      gsap.from(arrowRef.current, {
        opacity: 0,
        duration: deskEntrance.tapeDuration,
        delay: deskEntrance.arrowDelay,
        scrollTrigger: enter,
      });
    }, trackRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      ref={trackRef}
      data-desk-track
      className={`relative w-full ${reducedMotion ? "h-screen" : "h-desk-scroll"}`}
    >
      {/* The stage sticks to the top of the screen while the track scrolls
          past. Nothing above it may have overflow hidden/auto, or sticky stops
          working. The stage itself clips the grown picture. */}
      <div
        data-desk-stage
        className="sticky top-0 h-screen w-full overflow-hidden bg-void"
      >
        {/* The camera: the picture, the hint and the arrow grow together. */}
        <div ref={cameraRef} data-desk-camera className="absolute inset-0">
          <Image
            src="/story/rooms/room-desk-3840.webp"
            alt={deskImageAlt}
            fill
            sizes="100vw"
            loading="eager"
            className="object-cover"
          />
          <div ref={hintsRef} data-desk-hints className="absolute inset-0">
            <p
              ref={hintRef}
              className="tilt-right-xl absolute font-handwriting text-hand-lg text-paper text-shadow-image"
              style={{
                left: `${deskLayout.hint.left}%`,
                top: `${deskLayout.hint.top}%`,
              }}
            >
              {comeCloserHint}
            </p>
            {/* Decorative arrow, drawn in Figma (public/story). */}
            <div
              ref={arrowRef}
              aria-hidden="true"
              className="absolute"
              style={{
                left: `${deskLayout.arrow.left}%`,
                top: `${deskLayout.arrow.top}%`,
                width: `${deskLayout.arrow.width}%`,
              }}
            >
              <Image
                src="/story/arrow-to-laptop.svg"
                alt=""
                width={238}
                height={98}
                className="h-auto w-full"
              />
            </div>
          </div>
        </div>

        <div className="vignette pointer-events-none absolute inset-0" />

        {/* The chapter card, taped at the top. The Owner's name is the page's
            one <h1>. */}
        <div
          ref={cardRef}
          className="tilt-right absolute left-16 top-12 w-chapter-card-w rounded-sm bg-paper p-6 text-ink shadow-paper"
        >
          <div
            ref={tapeRef}
            aria-hidden="true"
            className="tilt-right-lg absolute -top-2 left-1/3 h-tape-h w-tape-w bg-tape"
          />
          <h1 className="font-typewriter text-caption text-ink/60">
            {ownerName}
          </h1>
          <p className="mt-1 font-typewriter text-caption tracking-label text-ink/60">
            {chapterLabel} {chapter.number}
          </p>
          <h2 className="mt-1 font-display text-card-title text-ink">
            {chapter.name}
          </h2>
        </div>
      </div>
    </div>
  );
}
