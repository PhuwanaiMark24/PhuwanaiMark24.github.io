"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import ChapterCard from "@/components/story/ChapterCard";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import HandwritingLine from "@/components/story/HandwritingLine";
import {
  handwritingTilt,
  notebook,
  notebookCardRise,
  notebookHidden,
  notebookOrigin,
  notebookPhoto,
  notebookNarrowMax,
  notebookShift,
  notebookShiftNarrow,
  notebookSpots,
  notebookSteps,
  notebookZoom,
} from "@/components/story/motion";
import { beliefs, believeQuote, chapterLabel, notebookImageAlt } from "@/content/story";

type SceneTwoProps = {
  reducedMotion: boolean;
};

const chapter = chapters[2];

// Is the screen narrow (a phone)? Read like "reduce motion" in StoryShell: the
// server always says no, and the browser says the truth after the page loads.
const narrowQuery = `(max-width: ${notebookNarrowMax}px)`;
function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(narrowQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
function getNarrow() {
  return window.matchMedia(narrowQuery).matches;
}
function getNarrowOnServer() {
  return false;
}

// The photo's box: in the photo's shape and at least as big as the stage (like
// object-cover), centred on `focus` (% of the photo's width) as near as the
// edges allow. Because it has the photo's shape, a place given as a % of the
// photo is the same place on any window. It is sized from the stage layer
// (`container-type: size`). Same maths as `notebookBox` in motion.ts.
function photoBox(focus: number) {
  const width = `max(100cqw, calc(100cqh * ${notebookPhoto.width} / ${notebookPhoto.height}))`;
  return {
    width,
    aspectRatio: `${notebookPhoto.width} / ${notebookPhoto.height}`,
    left: `clamp(calc(100cqw - ${width}), calc(50cqw - ${focus / 100} * ${width}), 0px)`,
    top: "50%",
    transform: "translateY(-50%)",
  };
}

// Scene 2: "I believe". A tall track (300vh) holds a stage that sticks to the
// screen. The photo is an open notebook. While the Visitor scrolls, the four
// handwritten sentences are wiped open on the left page one after another, from
// left to right (a two-line sentence: the first line, then the second), with no
// stretch of scroll where nothing is written, then a short hold (`notebookHold`)
// so the Visitor can read all four. At the same time the camera slowly
// pushes in on the left page (the photo and the writing are one layer, so they
// grow together) and the chapter card rises to its place. Each sentence lies at
// the angle of the paper. With reduced motion: nothing moves, the camera stays
// at 1 and the card is in its place, but the sentences are all there and tilted.
export default function SceneTwo({ reducedMotion }: SceneTwoProps) {
  const narrow = useSyncExternalStore(subscribeNarrow, getNarrow, getNarrowOnServer);
  const shifts = narrow ? notebookShiftNarrow : notebookShift;
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // Refs to the four tilted wrappers and to the four pictures inside them (the
  // pictures are what is wiped open). A ref callback in `map` fills the arrays.
  const tiltRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);

  // The angles. Set once with `gsap.set` and never animated, so it also runs
  // with reduced motion (the sentences are tilted there too). A layout effect
  // runs before the browser paints, so the sentences are not seen straight.
  useLayoutEffect(() => {
    const wrappers = tiltRefs.current.filter((item): item is HTMLDivElement => item !== null);
    if (wrappers.length !== beliefs.length) return;
    const ctx = gsap.context(() => {
      wrappers.forEach((wrapper, index) => {
        // Turned counter-clockwise (the right end goes up), around the middle
        // of the left edge.
        gsap.set(wrapper, { rotation: -handwritingTilt[index], transformOrigin: "0% 50%" });
      });
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    // Keep the elements themselves, not the refs: React sets every ref to null
    // before this cleanup runs, and GSAP still reads the stage's size and
    // reverts the timeline there. (Same lesson as scene 4.)
    const stage = stageRef.current;
    const camera = cameraRef.current;
    const card = cardRef.current;
    const lines = lineRefs.current.filter((line): line is HTMLDivElement => line !== null);
    if (!stage || !camera || !card || lines.length !== beliefs.length) return;
    setupGsap();
    const ctx = gsap.context(() => {
      // Start hidden with an explicit `set`. No CSS easing is set on these
      // elements, only GSAP moves them.
      lines.forEach((line, index) => {
        gsap.set(line, { clipPath: notebookHidden(beliefs[index]) });
      });
      gsap.set(camera, { transformOrigin: `${notebookOrigin.x}% ${notebookOrigin.y}%` });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: notebook.scrub,
          // The camera and the card read the stage's size: read again on a resize.
          invalidateOnRefresh: true,
        },
      });

      // One step per line of writing, each starting where the one before ends.
      // `immediateRender: false` keeps a later step from setting its start
      // value before its turn.
      notebookSteps(beliefs).forEach((step) => {
        tl.fromTo(
          lines[step.sentence],
          { clipPath: step.from },
          { clipPath: step.to, duration: step.duration, immediateRender: false },
          step.at,
        );
      });
      // The camera pushes in over the whole scene.
      tl.fromTo(
        camera,
        { scale: 1 },
        {
          scale: () => notebookZoom({ width: stage.clientWidth, height: stage.clientHeight }, beliefs),
          duration: 1,
        },
        0,
      );
      // The chapter card rises (more slowly than the picture) to its place.
      tl.fromTo(
        card,
        { y: () => notebookCardRise * stage.clientHeight },
        { y: 0, duration: 1 },
        0,
      );
      // An empty step at time 1 makes the timeline last exactly 1, so its
      // progress is the scroll's progress.
      tl.to({}, { duration: 0 }, 1);
    }, trackRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      ref={trackRef}
      data-notebook-track
      className={`relative w-full ${reducedMotion ? "h-screen" : "h-believe-scroll"}`}
    >
      {/* The stage sticks to the top of the screen while the track scrolls past.
          Nothing above it may have overflow hidden/auto, or sticky stops working. */}
      <div
        ref={stageRef}
        data-notebook-stage
        className="sticky top-0 h-screen w-full overflow-hidden bg-void"
        style={{ containerType: "size" }}
      >
        {/* `key`: the page first renders as "motion allowed" and GSAP hides the
            sentences; if the Visitor turns out to prefer reduced motion, React
            must start fresh elements, or GSAP's cleanup would put the old
            values back over the new ones. */}
        <div
          key={reducedMotion ? "still" : "moving"}
          data-notebook-box
          className="absolute"
          style={photoBox(notebook.focusX)}
        >
          {/* The camera layer: the photo and the writing are both inside it, so
              they grow together and the writing stays where it was put on the
              paper. It is the size of the photo, so its origin is a place in
              the photo. */}
          <div ref={cameraRef} data-notebook-camera className="absolute inset-0">
            <Image
              src="/story/rooms/room-notebook.webp"
              alt={notebookImageAlt}
              fill
              sizes="100vw"
              loading="lazy"
              className="object-cover"
            />
            {beliefs.map((belief, index) => (
              // The wrapper is turned; the picture inside it is wiped open, so
              // the wipe runs along the slope of the writing.
              <div
                key={belief.src}
                ref={(element) => {
                  tiltRefs.current[index] = element;
                }}
                data-hand-tilt
                className="absolute"
                style={{
                  left: `${notebookSpots[index].left + shifts[index]}%`,
                  top: `${notebookSpots[index].top}%`,
                  width: `${notebookSpots[index].width}%`,
                }}
              >
                <HandwritingLine
                  ref={(element) => {
                    lineRefs.current[index] = element;
                  }}
                  src={belief.src}
                  width={belief.width}
                  height={belief.height}
                  text={belief.text}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="vignette pointer-events-none absolute inset-0" />

        {/* The chapter card: this scene makes it `absolute` (the card holds the
            tape and has no `relative` of its own). GSAP moves the wrapper. */}
        <div
          ref={cardRef}
          className="absolute left-4 right-12 top-4 md:left-1/3 md:right-auto md:top-12 md:w-chapter-card-w"
        >
          <ChapterCard
            label={`${chapterLabel} ${chapter.number}`}
            name={chapter.name}
            epigraph={believeQuote}
            className="tilt-left-md relative"
          />
        </div>
      </div>
    </div>
  );
}
