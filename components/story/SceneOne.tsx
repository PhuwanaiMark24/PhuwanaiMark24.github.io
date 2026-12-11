"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import LaptopScreen from "@/components/story/LaptopScreen";
import ProjectRooms from "@/components/story/ProjectRooms";
import {
  blurMinWidth,
  bwCaptionEase,
  bwFillScale,
  bwGrayLevel,
  bwOffset,
  bwWorld,
  deskCamera,
  deskCameraEase,
  deskEntrance,
  deskLayout,
  deskPhoto,
  deskPolaroids,
  deskScreenFadeEase,
  deskScreenStart,
  deskZoom,
  deskZoomScrollTop,
  polaroidsStartOffset,
} from "@/components/story/motion";
import {
  chapterLabel,
  comeCloserHint,
  deskImageAlt,
  quietCaption,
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
// as the screen takes over. The scene then goes on (ticket 24 and 25): the
// screen grows to fill the stage, the picture fades to black and white (a
// scrubbed grayscale on the two picture layers only), a subtitle types in, and
// three gray project rooms appear (ProjectRooms). The stage is one sticky stage
// for the whole scene; two invisible "range" boxes (the desk part and the new
// part) give ScrollTrigger its two scroll ranges.
// With reduced motion: the still desk with everything visible, then the still
// screen with the Polaroids below it, then the still gray rooms.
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
  // The black and white part.
  const stageRef = useRef<HTMLDivElement>(null);
  const bwTrackRef = useRef<HTMLDivElement>(null);
  const cameraLayerRef = useRef<HTMLDivElement>(null);
  const screenLayerRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const deepVignetteRef = useRef<HTMLDivElement>(null);
  const roomsRef = useRef<HTMLDivElement>(null);
  const captionBoxRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLSpanElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
  // State: have the rooms started to appear? Until then nothing in them can be
  // reached. With reduced motion they are always open.
  const [roomsOpen, setRoomsOpen] = useState(false);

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

      // ---- The black and white world ----
      // Every element is taken into a variable now: GSAP calls the functions
      // below later (and again while it reverts), when React may have set the
      // refs to null.
      const stage = stageRef.current!;
      const bwTrack = bwTrackRef.current!;
      const screenBox = screenRef.current!;
      const cameraLayer = cameraLayerRef.current!;
      const screenLayer = screenLayerRef.current!;
      const dim = dimRef.current!;
      const deepVignette = deepVignetteRef.current!;
      const captionBox = captionBoxRef.current!;
      const caption = captionRef.current!;
      const revealed = Array.from(roomsRef.current!.querySelectorAll("[data-bw-reveal]"));
      const narrow = !window.matchMedia(blurMinWidth).matches;
      // One scroll range of the new part: from `from` to `to` (shares of it).
      const span = (from: number, to: number) => ({
        trigger: bwTrack,
        start: () => `top+=${bwOffset(from, bwTrack.offsetHeight, window.innerHeight)} top`,
        end: () => `top+=${bwOffset(to, bwTrack.offsetHeight, window.innerHeight)} top`,
        scrub: bwWorld.scrub,
        invalidateOnRefresh: true,
      });

      // The laptop screen grows until it fills the stage. It is the screen's
      // layer that grows (the screen box inside is already tweened above).
      gsap.to(screenLayer, {
        scale: () =>
          bwFillScale(
            { width: stage.clientWidth, height: stage.clientHeight },
            { width: screenBox.offsetWidth, height: screenBox.offsetHeight },
          ),
        ease: "none",
        scrollTrigger: span(bwWorld.fill.from, bwWorld.fill.to),
      });

      // The colour drains out of the two picture layers. A plain number goes
      // from 0 to 1 and each update writes it as a grayscale filter (none while
      // it is 0, so the big picture carries no filter until the fade starts).
      // On a narrow screen it moves in a few jumps (fewer repaints).
      const gray = { level: 0 };
      gsap.to(gray, {
        level: 1,
        ease: "none",
        onUpdate: () => {
          const level = bwGrayLevel(gray.level, narrow ? bwWorld.coarseSteps : 0);
          const filter = level > 0 ? `grayscale(${level})` : "";
          cameraLayer.style.filter = filter;
          screenLayer.style.filter = filter;
        },
        scrollTrigger: span(bwWorld.gray.from, bwWorld.gray.to),
      });
      gsap.to(deepVignette, {
        opacity: 1,
        ease: "none",
        scrollTrigger: span(bwWorld.gray.from, bwWorld.gray.to),
      });

      // The paper screen fades away and a dark layer comes in behind the rooms.
      gsap.to(screenLayer, {
        opacity: 0,
        ease: "none",
        scrollTrigger: span(bwWorld.screenOut.from, bwWorld.screenOut.to),
      });
      gsap.to(dim, {
        opacity: 1,
        ease: "none",
        scrollTrigger: span(bwWorld.screenOut.from, bwWorld.screenOut.to),
      });

      // The subtitle: its box fades in and out (one tween, one ease), and the
      // letters type in while the scroll goes from `at` to `typed`.
      gsap.to(captionBox, {
        opacity: 1,
        ease: bwCaptionEase,
        scrollTrigger: span(bwWorld.caption.at, bwWorld.caption.out),
      });
      const typed = { count: 0 };
      gsap.to(typed, {
        count: quietCaption.length,
        ease: "none",
        onUpdate: () => {
          caption.textContent = quietCaption.slice(0, Math.round(typed.count));
        },
        scrollTrigger: span(bwWorld.caption.at, bwWorld.caption.typed),
      });

      // The back button and the rooms come up one after another. Hidden by `set`, shown by `to`
      // (never `from`). autoAlpha also sets visibility, so a hidden room cannot
      // be tabbed to; `roomsOpen` makes the whole layer inert until then.
      gsap.set(revealed, { autoAlpha: 0, y: bwWorld.rooms.fly });
      // (GSAP may draw the first frame before `gsap.to` has returned, so the
      // update must cope with the tween not being there yet.)
      const shown: { tween?: gsap.core.Tween } = {};
      shown.tween = gsap.to(revealed, {
        autoAlpha: 1,
        y: 0,
        duration: bwWorld.rooms.duration,
        stagger: bwWorld.rooms.stagger,
        ease: "power2.out",
        onUpdate: () => {
          if (shown.tween) setRoomsOpen(shown.tween.progress() > 0);
        },
        scrollTrigger: span(bwWorld.rooms.from, bwWorld.rooms.to),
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
    // Leave no filter behind on the two picture layers (reverting a plain
    // number does not undo what its updates wrote).
    const cameraLayer = cameraLayerRef.current;
    const screenLayer = screenLayerRef.current;
    return () => {
      ctx.revert();
      if (cameraLayer) cameraLayer.style.filter = "";
      if (screenLayer) screenLayer.style.filter = "";
    };
  }, [reducedMotion]);

  // "back to the desk": scroll to where the camera has finished zooming into
  // the laptop (with reduced motion: to the still screen), at once when motion
  // is reduced and smoothly otherwise.
  function handleBack() {
    const track = trackRef.current;
    const still = stillRef.current;
    if (!track) return;
    const top =
      reducedMotion && still
        ? still.getBoundingClientRect().top + window.scrollY
        : deskZoomScrollTop({
            trackTop: track.getBoundingClientRect().top + window.scrollY,
            trackHeight: track.offsetHeight,
            viewport: window.innerHeight,
          });
    window.scrollTo({ top, behavior: reducedMotion ? "instant" : "smooth" });
  }

  return (
    <>
      {/* The whole scene: tall, with one sticky stage. Inside it two empty
          boxes only measure scroll for ScrollTrigger: the desk part (the first
          500vh: the camera, the screen, the Polaroids) and the black and white
          part (the last 400vh, which ends when the stage lets go). With
          reduced motion the scene is one screen tall. */}
      <div
        data-desk-world
        className={`relative w-full ${reducedMotion ? "h-screen" : "h-desk-world-scroll"}`}
      >
        <div
          ref={trackRef}
          data-desk-track
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 ${reducedMotion ? "h-screen" : "h-desk-scroll"}`}
        />
        {!reducedMotion && (
          <div
            ref={bwTrackRef}
            data-bw-track
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-bw-scroll"
          />
        )}
        {/* The stage sticks to the top of the screen while the scene scrolls
            past. Nothing above it may have overflow hidden/auto, or sticky
            stops working. The stage itself clips the grown picture. */}
        <div
          ref={stageRef}
          data-desk-stage
          className="sticky top-0 h-screen w-full overflow-hidden bg-void"
        >
          {/* The camera: the picture, the hint and the arrow grow together.
              This layer also carries the grayscale (the camera inside grows
              by GSAP; a filter here costs a screen-sized surface only). */}
          <div
            ref={cameraLayerRef}
            className="absolute inset-0 flex items-center justify-center"
          >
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
                    width={deskLayout.arrow.file.width}
                    height={deskLayout.arrow.file.height}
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
            <div ref={screenLayerRef} className={screenLayerClass}>
              <div
                ref={screenRef}
                data-desk-screen
                className={`${screenBoxClass} opacity-0`}
              >
                <LaptopScreen projects={storyProjects} />
              </div>
            </div>
          )}

          {/* The black and white part (not with reduced motion: that gets its
              own still screen below). All of it is drawn after the screen, so
              it must let the pointer through, except the rooms. */}
          {!reducedMotion && (
            <>
              <div
                ref={dimRef}
                data-bw-dim
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-void/80 opacity-0"
              />
              <div
                ref={deepVignetteRef}
                data-bw-vignette
                aria-hidden="true"
                className="vignette-deep pointer-events-none absolute inset-0 opacity-0"
              />
              {/* The subtitle, like the door's in scene 0: a screen reader gets
                  the whole sentence at once, the typed copy is hidden from it,
                  and an invisible copy keeps the box one size. */}
              <div
                ref={captionBoxRef}
                data-bw-caption
                className="pointer-events-none absolute bottom-24 left-1/2 z-20 grid -translate-x-1/2 rounded-sm bg-void/80 px-6 py-2 font-typewriter text-body text-paper opacity-0 shadow-paper"
              >
                <span className="sr-only">{quietCaption}</span>
                <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                  {quietCaption}
                </span>
                <span
                  ref={captionRef}
                  aria-hidden="true"
                  className="col-start-1 row-start-1 text-center"
                />
              </div>
            </>
          )}

          <div className="vignette pointer-events-none absolute inset-0" />

          {/* The rooms layer is drawn after the vignettes, so they do not darken
              the rooms or the back button. */}
          {!reducedMotion && (
            <div ref={roomsRef} data-bw-world className="pointer-events-none absolute inset-0">
              <ProjectRooms open={roomsOpen} reducedMotion={false} onBack={handleBack} />
            </div>
          )}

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
          ref={stillRef}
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
      {/* Reduced motion: the black and white world is a still screen too, with
          the three gray rooms already there (they still change colour when
          pointed at, focused or tapped). */}
      {reducedMotion && (
        <div data-bw-still className="relative h-screen w-full overflow-hidden bg-void-mono">
          <ProjectRooms open reducedMotion onBack={handleBack} />
        </div>
      )}
    </>
  );
}
