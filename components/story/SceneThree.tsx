"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { BookOpen, Images, Play } from "lucide-react";
import BookDialog from "@/components/story/BookDialog";
import ChapterCard from "@/components/story/ChapterCard";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import {
  blurMinWidth,
  blurSteps,
  eyesBlurPx,
  shelf,
  shelfFramesPan,
  shelfPhoto,
  shelfStops,
} from "@/components/story/motion";
import PhotoGalleryDialog from "@/components/story/PhotoGalleryDialog";
import StoryDialog from "@/components/story/StoryDialog";
import {
  book,
  chapterLabel,
  frameButtonLabel,
  intoCards,
  shelfFrames,
  shelfFramesHint,
  shelfImageAlt,
  shelfLogo,
  shelfQuote,
  stainedFrames,
  stainedLabels,
  stainedQuote,
} from "@/content/story";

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
  // If given, the whole note is a button (READING opens the book dialog) and
  // `openLabel` is the line that says so.
  onOpen?: () => void;
  openLabel?: string;
};

// A small paper note held with a red pin: a label ("PLAYING") and a line. Used
// twice in this scene (PLAYING and READING). The scene says where it goes and
// how it turns through `className`. A button may only hold phrasing content, so
// the lines are spans (`block` makes them stack like paragraphs).
function NoteCard({ label, text, className = "", onOpen, openLabel }: NoteCardProps) {
  const body: ReactNode = (
    <>
      <span
        aria-hidden="true"
        className="absolute -top-2 left-1/2 block h-4 w-4 -translate-x-1/2 rounded-full bg-stamp"
      >
        <span className="absolute left-1 top-1 block h-1 w-1 rounded-full bg-paper" />
      </span>
      <span className="block font-typewriter text-caption tracking-label text-ink/80">{label}</span>
      <span className="mt-2 block font-handwriting text-hand text-ink">{text}</span>
      {onOpen && (
        <span className="mt-4 flex items-center gap-2 font-typewriter text-small text-ink underline">
          <BookOpen size={16} aria-hidden="true" />
          {openLabel}
        </span>
      )}
    </>
  );
  const look = `rounded-sm bg-paper p-6 text-ink shadow-paper ${className}`;
  if (!onOpen) return <div className={look}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${look} block w-full text-left hover:shadow-paper-lifted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent`}
    >
      {body}
    </button>
  );
}

// Scene 3: "What I'm into". A tall track (400vh) holds a stage that sticks to the
// screen. The photo is a dark bookshelf. While the Visitor scrolls, the photo
// whips in from the left (blurred in steps on a wide screen), the camera zooms on
// the books (the READING card appears) and then on the white game controller (a
// plain ring and the PLAYING card appear). At the end the camera backs out to
// the whole shelf and the three picture frames on the top row become buttons
// that open a photo gallery; the READING card is a button that opens the book.
// The words are real text on top of the photo. With reduced motion: nothing
// moves, the ring is on the controller, the whole shelf is shown with its three
// frame buttons, and the three cards come under the photo, in the page flow.
export default function SceneThree({ reducedMotion }: SceneThreeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const ringWrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const chapterRef = useRef<HTMLDivElement>(null);
  const readingRef = useRef<HTMLDivElement>(null);
  const playingRef = useRef<HTMLDivElement>(null);
  const framesRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  // State: which frame's gallery is open (the id is kept after it closes, so
  // the dialog never loses its words while it closes) and is the book open?
  const [frameId, setFrameId] = useState(shelfFrames[0].id);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  // The game story dialog: is it open, and has the Visitor shown interest in the
  // controller (then the first pictures are fetched, not before)?
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyWarm, setStoryWarm] = useState(false);
  const controllerButtonRef = useRef<HTMLButtonElement>(null);
  const controllerHintRef = useRef<HTMLParagraphElement>(null);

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
    const frames = framesRef.current;
    const hint = hintRef.current;
    const controllerHint = controllerHintRef.current;
    if (!stage || !slide || !camera || !ringWrap || !ring) return;
    if (!chapterCard || !reading || !playing || !frames || !hint || !controllerHint) return;
    const frameRings = Array.from(frames.querySelectorAll("[data-frame-ring]"));
    setupGsap();
    const wide = window.matchMedia(blurMinWidth).matches;
    const ctx = gsap.context(() => {
      const size = () => ({ width: stage.clientWidth, height: stage.clientHeight });
      const stops = () => shelfStops(size());
      // The camera along the row of frames, at the end.
      const row = () =>
        shelfFramesPan(
          size(),
          shelfFrames.map((frame) => frame.spot),
        );

      // Things start hidden by an explicit `set` and are shown by `to` with plain
      // numbers, and no CSS easing is set on them: the same rule as the other scenes.
      gsap.set(slide, { xPercent: -100 });
      if (wide) gsap.set(slide, { filter: `blur(${eyesBlurPx.wide}px)` });
      gsap.set(camera, { transformOrigin: "0 0" });
      // `autoAlpha` is opacity plus `visibility: hidden` at 0.
      gsap.set(ringWrap, { autoAlpha: 0 });
      gsap.set([reading, playing], { autoAlpha: 0, y: shelf.rise });
      // `autoAlpha` also makes a hidden button impossible to focus or click.
      gsap.set([frames, hint], { autoAlpha: 0 });
      gsap.set(controllerHint, { autoAlpha: 0 });

      // The plain ring breathes (one tween, not tied to the scroll).
      gsap.set(ring, { opacity: shelf.ring.low });
      gsap.to(ring, {
        opacity: 1,
        duration: shelf.ring.seconds,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      // The rings round the three frames breathe the same way.
      gsap.set(frameRings, { opacity: shelf.frameRing.low });
      gsap.to(frameRings, {
        opacity: 1,
        duration: shelf.frameRing.seconds,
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
      // `autoAlpha`, not `opacity`: the card is at the top left, over the first
      // frame, and must not catch its clicks once it has gone.
      tl.to(chapterCard, { autoAlpha: 0, duration: shelf.chapterCard.duration }, shelf.chapterCard.out);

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
      // The ring is a button (it opens the game story) and its hint comes with it.
      tl.to([ringWrap, controllerHint], { autoAlpha: 1, duration: shelf.ring.duration }, shelf.ring.at);
      tl.to(
        playing,
        { autoAlpha: 1, y: 0, duration: shelf.playing.duration, ease: "power2.out" },
        shelf.playing.at,
      );

      // The way back: the PLAYING card and the hint go, the camera backs out to
      // the whole shelf (a narrow screen: to the first frame). The ring stays,
      // so the controller can be pressed also in the overview.
      tl.to([controllerHint, playing], { autoAlpha: 0, duration: shelf.controllerOut.duration }, shelf.controllerOut.at);
      tl.fromTo(
        camera,
        {
          scale: () => stops().controller.scale,
          x: () => stops().controller.x,
          y: () => stops().controller.y,
        },
        {
          scale: () => row().from.scale,
          x: () => row().from.x,
          y: () => row().from.y,
          duration: shelf.toOverview.duration,
          ease: "power2.inOut",
          immediateRender: false,
        },
        shelf.toOverview.at,
      );
      // The frame buttons and the hint appear; a narrow screen then pans along
      // the row (a wide one has nothing to pan: both ends are the same).
      tl.to([frames, hint], { autoAlpha: 1, duration: shelf.frames.duration }, shelf.frames.at);
      tl.fromTo(
        camera,
        { scale: () => row().from.scale, x: () => row().from.x, y: () => row().from.y },
        {
          scale: () => row().to.scale,
          x: () => row().to.x,
          y: () => row().to.y,
          duration: shelf.frames.pan.duration,
          immediateRender: false,
        },
        shelf.frames.pan.at,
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
        <NoteCard
          {...intoCards[1]}
          className="tilt-right-md relative"
          onOpen={() => setBookOpen(true)}
          openLabel={book.buttonLabel}
        />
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
        className={
          reducedMotion
            ? "relative w-full overflow-hidden bg-void"
            : "sticky top-0 h-screen w-full overflow-hidden bg-void"
        }
        style={reducedMotion ? undefined : { containerType: "size" }}
      >
        {/* `key`: the page first renders as "motion allowed" and GSAP moves and
            hides things; if the Visitor turns out to prefer reduced motion, React
            must start fresh elements, or GSAP's cleanup would put the old values
            back over the new ones. */}
        <div
          key={reducedMotion ? "still" : "moving"}
          ref={slideRef}
          className={reducedMotion ? "relative" : "absolute inset-0"}
        >
          {/* The camera: fills the stage and is what GSAP moves and grows
              (origin: its top left corner). The cards are NOT inside it, so
              their text keeps its size. */}
          <div
            ref={cameraRef}
            data-shelf-camera
            className={reducedMotion ? "relative" : "absolute inset-0"}
          >
            {/* With reduced motion the whole shelf is shown, as wide as the
                screen and in the photo's shape (nothing is cut off, so the
                three frame buttons are all on the screen, also on a phone). */}
            <div
              data-shelf-box
              className={reducedMotion ? "relative w-full" : "absolute"}
              style={
                reducedMotion
                  ? { aspectRatio: `${shelfPhoto.width} / ${shelfPhoto.height}` }
                  : photoBox(shelf.focusX)
              }
            >
              <Image
                src="/story/rooms/room-shelf.webp"
                alt={shelfImageAlt}
                fill
                sizes="100vw"
                loading="lazy"
                className="object-cover"
              />
              {/* The CEDT logo in the frame in the middle: a white picture filling
                  the frame's white paper (`bg-on-accent` is plain white), not a button. In the photo's layer, so it stays
                  on the frame when the camera moves. */}
              <div
                data-shelf-logo
                className="absolute bg-on-accent"
                style={{
                  left: `${shelfLogo.spot.left}%`,
                  top: `${shelfLogo.spot.top}%`,
                  width: `${shelfLogo.spot.width}%`,
                  height: `${shelfLogo.spot.height}%`,
                }}
              >
                <Image
                  src={shelfLogo.src}
                  alt={shelfLogo.alt}
                  fill
                  unoptimized
                  sizes="20vw"
                  className="object-contain"
                />
              </div>
              {/* The ring on the controller is a button: it opens the game story.
                  It is in the photo's layer, so it stays on the controller when
                  the camera moves. While it is hidden (autoAlpha) it cannot take
                  focus or clicks. Showing interest (focus, hover, touch) starts
                  fetching the first pictures. */}
              <div
                ref={ringWrapRef}
                className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
                style={{ ...ringSpot, width: `${shelf.ring.size}%` }}
              >
                <button
                  ref={controllerButtonRef}
                  type="button"
                  data-controller-button
                  aria-label={stainedLabels.open}
                  onFocus={() => setStoryWarm(true)}
                  onPointerEnter={() => setStoryWarm(true)}
                  onPointerDown={() => setStoryWarm(true)}
                  onClick={() => {
                    setStoryWarm(true);
                    setStoryOpen(true);
                  }}
                  className="relative block h-full min-h-12 w-full min-w-12 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  <span ref={ringRef} aria-hidden="true" className="block h-full w-full rounded-full border-2 border-paper" />
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full bg-void/70 p-2 text-paper"
                  >
                    <Play size={16} aria-hidden="true" />
                  </span>
                </button>
              </div>
              {/* The three frame buttons, over the frames. They are in the photo's
                  layer, so they zoom and pan with it and stay on their frames.
                  The layer lets clicks through; only the buttons catch them. */}
              <div ref={framesRef} data-frames className="pointer-events-none absolute inset-0">
                {shelfFrames.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    data-frame-button={frame.id}
                    aria-label={frameButtonLabel(frame)}
                    onClick={() => {
                      setFrameId(frame.id);
                      setGalleryOpen(true);
                    }}
                    className="pointer-events-auto absolute min-h-12 min-w-12 rounded-sm hover:bg-paper/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    style={{
                      left: `${frame.spot.left}%`,
                      top: `${frame.spot.top}%`,
                      width: `${frame.spot.width}%`,
                      height: `${frame.spot.height}%`,
                    }}
                  >
                    {/* The ring breathes with motion; with reduced motion it is still. */}
                    <span
                      data-frame-ring
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 rounded-sm border-2 border-paper ${reducedMotion ? "opacity-70" : ""}`}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-1 block rounded-full bg-void/70 p-1 text-paper"
                    >
                      <Images size={16} aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="vignette pointer-events-none absolute inset-0" />

        {/* The hint is only a picture of what the buttons already say. With
            motion it floats at the bottom of the stage; with reduced motion it
            is a line under the photo. */}
        <p
          ref={hintRef}
          data-frames-hint
          aria-hidden="true"
          className={
            reducedMotion
              ? "mx-auto my-4 w-fit rounded-sm bg-paper px-4 py-2 font-typewriter text-small text-ink shadow-paper"
              : "pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-sm bg-paper px-4 py-2 font-typewriter text-small text-ink shadow-paper"
          }
        >
          {shelfFramesHint}
        </p>

        <p
          ref={controllerHintRef}
          data-controller-hint
          aria-hidden="true"
          className={
            reducedMotion
              ? "hidden"
              : "pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-sm bg-paper px-4 py-2 font-typewriter text-small text-ink shadow-paper"
          }
        >
          {stainedLabels.hint}
        </p>

        {!reducedMotion && cards}
      </div>
      <PhotoGalleryDialog
        frame={shelfFrames.find((frame) => frame.id === frameId) ?? shelfFrames[0]}
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        reducedMotion={reducedMotion}
      />
      <StoryDialog
        frames={stainedFrames}
        quote={stainedQuote}
        labels={stainedLabels}
        open={storyOpen}
        warm={storyWarm}
        reducedMotion={reducedMotion}
        onClose={() => {
          setStoryOpen(false);
          // Back to the controller, where the Visitor pressed.
          controllerButtonRef.current?.focus();
        }}
      />
      <BookDialog open={bookOpen} onClose={() => setBookOpen(false)} reducedMotion={reducedMotion} />
      {reducedMotion && (
        <div className="flex flex-col items-center gap-6 px-4 py-12 md:flex-row md:items-start md:justify-center">
          {cards}
        </div>
      )}
    </div>
  );
}
