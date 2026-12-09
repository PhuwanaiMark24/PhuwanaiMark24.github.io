"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import LaptopScreen from "@/components/story/LaptopScreen";
import {
  blurMinWidth,
  deskCamera,
  deskCameraEase,
  deskEntrance,
  deskLayout,
  deskPhoto,
  deskPolaroids,
  deskScreenFadeEase,
  deskScreenStart,
  deskZoom,
  polaroidsStartOffset,
} from "@/components/story/motion";
import {
  chapterLabel,
  comeCloserHint,
  deskImageAlt,
  storyProjects,
} from "@/content/story";

type SceneOneProps = {
  reducedMotion: boolean;
  // The Owner's name. It is the page's one <h1>, shown on the chapter card.
  ownerName: string;
};

const chapter = chapters[1];

// The photo's box: as big as the stage covers (like object-cover), and in the
// photo's own shape, so a place given as a % of the photo is the same place on
// any window. The stage centres it (the extra is clipped by the stage).
const photoBox = {
  width: "max(100%, calc(100vh * 3840 / 2143))",
  aspectRatio: `${deskPhoto.width} / ${deskPhoto.height}`,
};

// The DOM laptop screen. Narrow screens: almost the whole stage, below the
// tabs. From md up: the shape of the real display, centred, as wide as
// --spacing-laptop-w says (never wider than the stage).
const screenBoxClass =
  "pointer-events-auto h-full w-full md:h-auto md:w-laptop-w md:max-w-full md:aspect-laptop";
const screenLayerClass =
  "pointer-events-none absolute inset-0 flex items-center justify-center px-4 pb-4 pt-16 md:p-0";

// Scene 1: the desk. A tall "track" (500vh) holds a stage that sticks to the
// screen while the Visitor scrolls. Scrolling walks the camera toward the desk
// (the picture grows), then zooms into the laptop: the screen drawn in the DOM
// fades in over the photo and the three Polaroids fly in. The chapter card falls
// in first, then "come closer" and an arrow fade in; the card fades out again
// as the screen takes over. With reduced motion: the still desk with
// everything visible, then the still screen with the Polaroids below it.
export default function SceneOne({ reducedMotion, ownerName }: SceneOneProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const hintsRef = useRef<HTMLDivElement>(null);
  const cardWrapRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    // The shell registers ScrollTrigger too, but a child effect runs first.
    setupGsap();
    const ctx = gsap.context(() => {
      // The camera: scrubbed, so it moves exactly as far as the Visitor scrolls.
      // One tween from 1 to finalScale; the ease fits the walk and the zoom
      // (two parts with their own speed) into it.
      const scrub = {
        trigger: trackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: deskCamera.scrub,
      };
      gsap.to(cameraRef.current, {
        scale: deskZoom.finalScale,
        transformOrigin: `${deskCamera.originX}% ${deskCamera.originY}%`,
        ease: deskCameraEase,
        scrollTrigger: scrub,
      });

      // The DOM screen: it fades in once the photo is at its sharpest, and
      // (on a wide screen) grows with the camera from the size of the laptop
      // screen on the photo, so it stays on the laptop. On a narrow screen it
      // only fades in.
      if (window.matchMedia(blurMinWidth).matches) {
        gsap.set(screenRef.current, {
          ...deskScreenStart,
          transformOrigin: "50% 50%",
        });
        gsap.to(screenRef.current, {
          scale: 1,
          xPercent: 0,
          yPercent: 0,
          ease: deskCameraEase,
          scrollTrigger: scrub,
        });
      }
      gsap.to(screenRef.current, {
        opacity: 1,
        ease: deskScreenFadeEase,
        scrollTrigger: scrub,
      });
      // The chapter card goes while the screen comes. Its own wrapper is
      // tweened, so this does not fight the card's entrance below.
      gsap.to(cardWrapRef.current, {
        opacity: 0,
        ease: deskScreenFadeEase,
        scrollTrigger: scrub,
      });

      // The Polaroids fly up one after another, once, when the scroll reaches
      // the end of the zoom. They stay in the DOM; before this they are only
      // at opacity 0. They are hidden by an explicit `set` and shown by a `to`
      // with plain numbers (not `from`): `from` reads the end values back from
      // the page (`invalidateOnRefresh`), and a CSS transition could make it
      // read a half-way value. For the same reason the Polaroids carry no
      // `transition` on opacity or transform (see LaptopScreen).
      const track = trackRef.current!;
      const polaroids = Array.from(screenRef.current!.querySelectorAll("article"));
      gsap.set(polaroids, { opacity: 0, y: deskPolaroids.fly });
      gsap.to(polaroids, {
        opacity: 1,
        y: 0,
        duration: deskPolaroids.duration,
        stagger: deskPolaroids.stagger,
        ease: "power2.out",
        scrollTrigger: {
          trigger: track,
          start: () =>
            `top+=${polaroidsStartOffset(track.offsetHeight, window.innerHeight)} top`,
          once: true,
          invalidateOnRefresh: true,
        },
      });

      // The hint and the arrow fade out while the camera starts to move: at
      // 30% of the scroll they are gone, before the zoom pushes the hint off
      // the screen. They sit in their own wrapper, so this does not fight the
      // entrance fade-in of each one.
      gsap.to(hintsRef.current, {
        opacity: 0,
        // 0 until the scroll starts, 1 (fully faded) at hintFadeEnd.
        ease: (progress: number) =>
          Math.min(1, progress / deskCamera.hintFadeEnd),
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
    <>
      <div
        ref={trackRef}
        data-desk-track
        className={`relative w-full ${reducedMotion ? "h-screen" : "h-desk-scroll"}`}
      >
        {/* The stage sticks to the top of the screen while the track scrolls
            past. Nothing above it may have overflow hidden/auto, or sticky
            stops working. The stage itself clips the grown picture. */}
        <div
          data-desk-stage
          className="sticky top-0 h-screen w-full overflow-hidden bg-void"
        >
          {/* The camera: the picture, the hint and the arrow grow together. */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              ref={cameraRef}
              data-desk-camera
              className="relative shrink-0"
              style={photoBox}
            >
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
          </div>

          {/* The laptop screen in the DOM. It is NOT in the camera layer: it
              grows by GSAP, so its text keeps its normal size. Hidden
              (opacity-0) until GSAP fades it in. */}
          {!reducedMotion && (
            <div className={screenLayerClass}>
              <div
                ref={screenRef}
                data-desk-screen
                className={`${screenBoxClass} opacity-0`}
              >
                <LaptopScreen projects={storyProjects} />
              </div>
            </div>
          )}

          <div className="vignette pointer-events-none absolute inset-0" />

          {/* The chapter card, taped at the top. The Owner's name is the
              page's one <h1>. The wrapper lets the card fade out later
              without fighting its own entrance. */}
          <div
            ref={cardWrapRef}
            className="pointer-events-none absolute inset-0"
          >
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
      </div>

      {/* Reduced motion: no zoom. A second still screen follows the desk: the
          photo at full zoom (decoration) with the paper screen and the three
          Polaroids on it, all visible. */}
      {reducedMotion && (
        <div
          data-desk-still
          className="relative h-screen w-full overflow-hidden bg-void"
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="relative shrink-0"
              style={{
                ...photoBox,
                transform: `scale(${deskZoom.finalScale})`,
                transformOrigin: `${deskCamera.originX}% ${deskCamera.originY}%`,
              }}
            >
              <Image
                src="/story/rooms/room-desk-3840.webp"
                alt=""
                fill
                sizes="100vw"
                loading="eager"
                className="object-cover"
              />
            </div>
          </div>
          <div className={screenLayerClass}>
            <div data-desk-screen className={screenBoxClass}>
              <LaptopScreen projects={storyProjects} />
            </div>
          </div>
          <div className="vignette pointer-events-none absolute inset-0" />
        </div>
      )}
    </>
  );
}
