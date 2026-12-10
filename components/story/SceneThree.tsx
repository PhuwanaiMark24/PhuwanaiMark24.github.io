"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import ChapterCard from "@/components/story/ChapterCard";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import {
  blurMinWidth,
  blurSteps,
  eyesBlurPx,
  shelf,
  shelfPhoto,
  shelfStops,
} from "@/components/story/motion";
import { chapterLabel, intoCards, shelfImageAlt, shelfQuote } from "@/content/story";

type SceneThreeProps = {
  reducedMotion: boolean;
};

const chapter = chapters[3];

// The photo's box: in the photo's shape and at least as big as the stage (like
// object-cover), centred on `focus` (% of the photo's width) as near as the
// edges allow. Because it has the photo's shape, a place given as a % of the
// photo is the same place on any window. It is sized from the stage layer
// (`container-type: size`). Same maths as `shelfBox` in motion.ts.
function photoBox(focus: number) {
  const width = `max(100cqw, calc(100cqh * ${shelfPhoto.width} / ${shelfPhoto.height}))`;
  return {
    width,
    aspectRatio: `${shelfPhoto.width} / ${shelfPhoto.height}`,
    left: `clamp(calc(100cqw - ${width}), calc(50cqw - ${focus / 100} * ${width}), 0px)`,
    top: "50%",
    transform: "translateY(-50%)",
  };
}

// Where the plain ring sits (% of the photo): the white game controller.
const ringSpot = { left: `${shelf.targets.controller.x}%`, top: `${shelf.targets.controller.y}%` };

type NoteCardProps = {
  label: string;
  text: string;
  className?: string;
};

// A small paper note held with a red pin: a label ("PLAYING") and a line. Used
// twice in this scene (PLAYING and READING). The scene says where it goes and
// how it turns through `className`.
function NoteCard({ label, text, className = "" }: NoteCardProps) {
  return (
    <div className={`rounded-sm bg-paper p-6 text-ink shadow-paper ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-stamp"
      >
        <span className="absolute left-1 top-1 block h-1 w-1 rounded-full bg-paper" />
      </div>
      <p className="font-typewriter text-caption tracking-label text-ink/80">{label}</p>
      <p className="mt-2 font-handwriting text-hand text-ink">{text}</p>
    </div>
  );
}

// Scene 3: "What I'm into". A tall track (400vh) holds a stage that sticks to the
// screen. The photo is a dark bookshelf. While the Visitor scrolls, the photo
// whips in from the left (blurred in steps on a wide screen), the camera zooms on
// the books (the READING card appears) and then on the white game controller (a
// plain ring and the PLAYING card appear). The words are real text on top of the
// photo. With reduced motion: nothing moves, the ring is on the controller and
// the three cards come under the photo, in the page flow.
export default function SceneThree({ reducedMotion }: SceneThreeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const ringWrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef<HTMLDivElement>(null);
  const readingRef = useRef<HTMLDivElement>(null);
  const playingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    // Keep the elements themselves, not the refs: React sets every ref to null
    // before this cleanup runs, and GSAP still reads the stage's size and
    // reverts the timeline there. (Same lesson as scenes 2 and 4.)
    const stage = stageRef.current;
    const slide = slideRef.current;
    const camera = cameraRef.current;
    const ringWrap = ringWrapRef.current;
    const ring = ringRef.current;
    const chapterCard = chapterRef.current;
    const reading = readingRef.current;
    const playing = playingRef.current;
    if (!stage || !slide || !camera || !ringWrap || !ring) return;
    if (!chapterCard || !reading || !playing) return;
    setupGsap();
    const wide = window.matchMedia(blurMinWidth).matches;
    const ctx = gsap.context(() => {
      const stops = () => shelfStops({ width: stage.clientWidth, height: stage.clientHeight });

      // Things start hidden by an explicit `set` and are shown by `to` with plain
      // numbers, and no CSS easing is set on them: the same rule as the other scenes.
      gsap.set(slide, { xPercent: -100 });
      if (wide) gsap.set(slide, { filter: `blur(${eyesBlurPx.wide}px)` });
      gsap.set(camera, { transformOrigin: "0 0" });
      // `autoAlpha` is opacity plus `visibility: hidden` at 0.
      gsap.set(ringWrap, { autoAlpha: 0 });
      gsap.set([reading, playing], { autoAlpha: 0, y: shelf.rise });

      // The plain ring breathes (one tween, not tied to the scroll).
      gsap.set(ring, { opacity: shelf.ring.low });
      gsap.to(ring, {
        opacity: 1,
        duration: shelf.ring.seconds,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // One timeline over the whole track. `scrub` ties it to the scroll in both
      // directions, so scrolling back undoes it.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: shelf.scrub,
          invalidateOnRefresh: true,
        },
      });

      // The whip-pan: the photo slides in from the left, fast and then slowing.
      tl.to(slide, { xPercent: 0, duration: shelf.whip.duration, ease: "power3.out" }, shelf.whip.at);
      // The blur goes in a few jumps, not on every frame (each radius is costly).
      if (wide) {
        tl.to(
          slide,
          { filter: "blur(0px)", duration: shelf.whip.duration, ease: `steps(${blurSteps.wide})` },
          shelf.whip.at,
        );
      }

      // The chapter card goes as the camera starts to move.
      tl.to(chapterCard, { opacity: 0, duration: shelf.chapterCard.duration }, shelf.chapterCard.out);

      // The camera: the whole shelf -> the books -> the controller.
      tl.fromTo(
        camera,
        { scale: 1, x: 0, y: 0 },
        {
          scale: () => stops().books.scale,
          x: () => stops().books.x,
          y: () => stops().books.y,
          duration: shelf.toBooks.duration,
          ease: "power2.inOut",
        },
        shelf.toBooks.at,
      );
      tl.fromTo(
        camera,
        {
          scale: () => stops().books.scale,
          x: () => stops().books.x,
          y: () => stops().books.y,
        },
        {
          scale: () => stops().controller.scale,
          x: () => stops().controller.x,
          y: () => stops().controller.y,
          duration: shelf.toController.duration,
          ease: "power2.inOut",
          immediateRender: false,
        },
        shelf.toController.at,
      );

      // The READING card is there while the camera is on the books.
      tl.to(
        reading,
        { autoAlpha: 1, y: 0, duration: shelf.reading.duration, ease: "power2.out" },
        shelf.reading.at,
      );
      tl.to(reading, { autoAlpha: 0, duration: shelf.reading.duration }, shelf.reading.out);

      // The ring and the PLAYING card come when the camera is on the controller.
      tl.to(ringWrap, { autoAlpha: 1, duration: shelf.ring.duration }, shelf.ring.at);
      tl.to(
        playing,
        { autoAlpha: 1, y: 0, duration: shelf.playing.duration, ease: "power2.out" },
        shelf.playing.at,
      );

      // An empty step at time 1 makes the timeline last exactly 1, so its
      // progress is the scroll's progress.
      tl.to({}, { duration: 0 }, 1);
    }, trackRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  // The three cards. With motion they sit on the stage (the chapter card top
  // left, the READING note bottom left, the PLAYING note top left; one note at a time). With reduced motion
  // they come under the photo, in the page flow, so they never cover it.
  // The books are high on the screen, so the READING note is at the bottom; the
  // controller is low (the photo ends under it), so the PLAYING note is at the
  // top, where the chapter card was.
  const place = reducedMotion
    ? "w-full md:w-story-card-w"
    : "absolute bottom-24 left-4 right-12 md:left-12 md:right-auto md:w-story-card-w";
  const placePlaying = reducedMotion
    ? "w-full md:w-story-card-w"
    : "absolute left-4 right-12 top-4 md:left-12 md:right-auto md:top-12 md:w-story-card-w";
  const cards = (
    <>
      <div
        ref={chapterRef}
        data-chapter-card
        className={
          reducedMotion
            ? "w-full md:w-chapter-card-w"
            : "absolute left-4 right-12 top-4 md:left-12 md:right-auto md:top-12 md:w-chapter-card-w"
        }
      >
        <ChapterCard
          label={`${chapterLabel} ${chapter.number}`}
          name={chapter.name}
          epigraph={shelfQuote}
          className="tilt-left-md relative"
        />
      </div>
      <div ref={readingRef} data-reading-card className={place}>
        <NoteCard {...intoCards[1]} className="tilt-right-md relative" />
      </div>
      <div ref={playingRef} data-playing-card className={placePlaying}>
        <NoteCard {...intoCards[0]} className="tilt-left-md relative" />
      </div>
    </>
  );

  return (
    <div
      ref={trackRef}
      data-shelf-track
      className={`relative w-full ${reducedMotion ? "" : "h-shelf-scroll"}`}
    >
      {/* The stage sticks to the top of the screen while the track scrolls past.
          Nothing above it may have overflow hidden/auto, or sticky stops working. */}
      <div
        ref={stageRef}
        data-shelf-stage
        className="sticky top-0 h-screen w-full overflow-hidden bg-void"
        style={{ containerType: "size" }}
      >
        {/* `key`: the page first renders as "motion allowed" and GSAP moves and
            hides things; if the Visitor turns out to prefer reduced motion, React
            must start fresh elements, or GSAP's cleanup would put the old values
            back over the new ones. */}
        <div key={reducedMotion ? "still" : "moving"} ref={slideRef} className="absolute inset-0">
          {/* The camera: fills the stage and is what GSAP moves and grows
              (origin: its top left corner). The cards are NOT inside it, so
              their text keeps its size. */}
          <div ref={cameraRef} data-shelf-camera className="absolute inset-0">
            <div data-shelf-box className="absolute" style={photoBox(shelf.focusX)}>
              <Image
                src="/story/rooms/room-shelf.webp"
                alt={shelfImageAlt}
                fill
                sizes="100vw"
                loading="lazy"
                className="object-cover"
              />
              {/* The plain ring on the controller: no logo, no drawing. */}
              <div
                ref={ringWrapRef}
                aria-hidden="true"
                className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
                style={{ ...ringSpot, width: `${shelf.ring.size}%` }}
              >
                <div ref={ringRef} className="h-full w-full rounded-full border-2 border-paper" />
              </div>
            </div>
          </div>
        </div>

        <div className="vignette pointer-events-none absolute inset-0" />

        {!reducedMotion && cards}
      </div>
      {reducedMotion && (
        <div className="flex flex-col items-center gap-6 px-4 py-12 md:flex-row md:items-start md:justify-center">
          {cards}
        </div>
      )}
    </div>
  );
}
