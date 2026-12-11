"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import CertificateDialog from "@/components/story/CertificateDialog";
import NoteDialog from "@/components/story/NoteDialog";
import ChapterCard from "@/components/story/ChapterCard";
import { chapters } from "@/components/story/chapters";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import { board, boardPhoto, boardStops, noteLandedAt, noteRing } from "@/components/story/motion";
import {
  boardColumns,
  boardImageAlt,
  certificate,
  certificateImage,
  chapterLabel,
  howIWorkCard,
  howIWorkQuote,
  stickyNote,
} from "@/content/story";

type SceneFourProps = {
  reducedMotion: boolean;
};

const chapter = chapters[4];

// The photo's box: in the photo's shape and at least as big as the stage (like
// object-cover). Because it has the photo's shape, a place given as a % of the
// photo is the same place on any window. `focus` (% of the photo's width) stays
// as near the middle as the edges allow. It is sized from the camera layer
// below (`container-type: size`). The same maths is `boardBox` in motion.ts.
function photoBox(focus: number) {
  const width = `max(100cqw, calc(100cqh * ${boardPhoto.width} / ${boardPhoto.height}))`;
  return {
    width,
    aspectRatio: `${boardPhoto.width} / ${boardPhoto.height}`,
    left: `clamp(calc(100cqw - ${width}), calc(50cqw - ${focus / 100} * ${width}), 0px)`,
    top: "50%",
    transform: "translateY(-50%)",
  };
}

// Figma S4 (1280x720), as % of the photo: where the three taped column labels
// start, how they tilt, and where the certificate text block sits.
const labelBox = [
  { left: 5.7, tilt: "tilt-right-md" },
  { left: 18, tilt: "tilt-left-md" },
  { left: 29.8, tilt: "tilt-right-md" },
];
const certificateBox = { x: 70.9, top: 18.9, width: 28.9 };
const stampSpot = { left: "73%", top: "41%" };

// Scene 4: "How I work". A tall track (350vh) holds a stage that sticks to the
// screen. The photo is a wall with a cork board (a kanban) and a framed blank
// certificate. While the Visitor scrolls, the camera looks at the board (an
// added Post-it moves To do, Doing, Done), goes to the frame (the certificate
// text appears and the stamp slams down), pulls back, and the story card
// appears. All words are real text on top of the photo. With reduced motion:
// nothing moves, the Post-it is in Done, and everything is there.
export default function SceneFour({ reducedMotion }: SceneFourProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const certificateRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<HTMLParagraphElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef<HTMLDivElement>(null);
  // State: is the photo of the real certificate open in its dialog?
  const [viewing, setViewing] = useState(false);
  // State: is the Owner's note open, and has the yellow Post-it landed in Done
  // (only then can the note button be reached)?
  const [reading, setReading] = useState(false);
  const [landed, setLanded] = useState(false);
  const noteButtonRef = useRef<HTMLButtonElement>(null);
  const noteRingRef = useRef<HTMLSpanElement>(null);

  // The ring round the note button blinks gently once the Post-it has landed.
  // (With reduced motion the ring just stays there, still.)
  useEffect(() => {
    if (reducedMotion || !landed) return;
    const ring = noteRingRef.current;
    if (!ring) return;
    const ctx = gsap.context(() => {
      gsap.set(ring, { opacity: 1 });
      gsap.to(ring, {
        opacity: noteRing.low,
        duration: noteRing.seconds,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
    });
    return () => ctx.revert();
  }, [reducedMotion, landed]);

  useEffect(() => {
    if (reducedMotion) return;
    // Keep the stage element itself, not the ref. GSAP calls `stops` again while
    // it reverts the timeline in the cleanup below, and by then React has set
    // `stageRef.current` to null. The element is still a real object, so
    // reading its size cannot throw (it reads 0, which a revert ignores).
    const stage = stageRef.current;
    const noteButton = noteButtonRef.current;
    if (!stage || !noteButton) return;
    // Tells React when the Post-it has landed, and again if the Visitor scrolls
    // back above it. `timeline.progress()` is the scroll's progress (the
    // timeline lasts exactly 1). Only a change sets state.
    let wasLanded = false;
    const checkLanded = (progress: number) => {
      const now = progress >= noteLandedAt;
      if (now === wasLanded) return;
      wasLanded = now;
      setLanded(now);
    };
    // The shell registers ScrollTrigger too, but a child effect runs first.
    setupGsap();
    const ctx = gsap.context(() => {
      // The stage's size is read when the timeline is made and again on every
      // refresh (a resize): the camera values below are functions and the
      // timeline is made with `invalidateOnRefresh`.
      const stops = () =>
        boardStops({
          width: stage.clientWidth,
          height: stage.clientHeight,
        });
      const first = board.sheet.stops[0];
      const cert = board.certificate;

      // Things start hidden by an explicit `set` and are shown by `to` with plain
      // numbers, and none has a CSS transition: the same rule as scenes 1 and 5.
      gsap.set(cameraRef.current, { transformOrigin: "0 0" });
      gsap.set(sheetRef.current, {
        opacity: 0,
        y: -board.sheet.appear.drop,
        left: `${first.x}%`,
        top: `${first.y}%`,
      });
      // The note button is hidden (and `inert`, from React) until the Post-it lands.
      gsap.set(noteButton, { autoAlpha: 0 });
      gsap.set(certificateRef.current, { opacity: 0, y: cert.rise });
      gsap.set(stampRef.current, { opacity: 0, scale: board.stamp.from });
      // `autoAlpha` is opacity plus `visibility: hidden` at 0, so the button on
      // the card cannot be reached with Tab before the card has appeared.
      gsap.set(cardRef.current, { autoAlpha: 0, y: board.card.rise });

      // One timeline over the whole track. `scrub` ties it to the scroll in both
      // directions, so scrolling back undoes it.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: () => checkLanded(tl.progress()),
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: board.scrub,
          invalidateOnRefresh: true,
        },
      });

      // The camera: board -> certificate -> the whole wall.
      tl.fromTo(
        cameraRef.current,
        { scale: () => stops().kanban.scale, x: () => stops().kanban.x, y: () => stops().kanban.y },
        {
          scale: () => stops().certificate.scale,
          x: () => stops().certificate.x,
          y: () => stops().certificate.y,
          duration: board.toCertificate.duration,
          ease: "power2.inOut",
        },
        board.toCertificate.at,
      );
      tl.fromTo(
        cameraRef.current,
        {
          scale: () => stops().certificate.scale,
          x: () => stops().certificate.x,
          y: () => stops().certificate.y,
        },
        {
          scale: () => stops().wall.scale,
          x: () => stops().wall.x,
          y: () => stops().wall.y,
          duration: board.toWall.duration,
          ease: "power2.inOut",
          immediateRender: false,
        },
        board.toWall.at,
      );

      // The added Post-it appears and moves To do -> Doing -> Done.
      tl.to(
        sheetRef.current,
        { opacity: 1, y: 0, duration: board.sheet.appear.duration, ease: "power2.out" },
        board.sheet.appear.at,
      );
      board.sheet.moves.forEach((move, index) => {
        const to = board.sheet.stops[index + 1];
        tl.to(
          sheetRef.current,
          { left: `${to.x}%`, top: `${to.y}%`, duration: move.duration, ease: "power2.inOut" },
          move.at,
        );
      });

      // The note button shows as the Post-it lands (and hides again on the way back).
      tl.to(noteButton, { autoAlpha: 1, duration: 0.01 }, noteLandedAt);

      // The certificate text, then the stamp slams down, then the story card.
      tl.to(
        certificateRef.current,
        { opacity: 1, y: 0, duration: cert.duration, ease: "power2.out" },
        cert.at,
      );
      tl.to(
        stampRef.current,
        { opacity: board.stamp.opacity, scale: 1, duration: board.stamp.duration, ease: "power3.in" },
        board.stamp.at,
      );
      tl.to(
        cardRef.current,
        { autoAlpha: 1, y: 0, duration: board.card.duration, ease: "power2.out" },
        board.card.at,
      );

      // The chapter card steps aside while the camera is on the certificate, and
      // comes back when the camera pulls back, but only where it cannot cover
      // the certificate (see `cardAtEnd`).
      tl.to(
        chapterRef.current,
        { opacity: 0, duration: board.toCertificate.duration / 2 },
        board.toCertificate.at,
      );
      tl.to(
        chapterRef.current,
        { opacity: () => (stops().cardAtEnd ? 1 : 0), duration: board.toWall.duration / 2 },
        board.toWall.at + board.toWall.duration / 2,
      );

      // An empty step at time 1 makes the timeline last exactly 1, so its
      // progress is the scroll's progress.
      tl.to({}, { duration: 0 }, 1);
    }, trackRef);
    return () => {
      ctx.revert();
      setLanded(false);
    };
  }, [reducedMotion]);

  // Where the Post-it sits before GSAP moves it (with reduced motion: in Done).
  const sheetAt = reducedMotion
    ? board.sheet.stops[board.sheet.stops.length - 1]
    : board.sheet.stops[0];

  // The two cards. With motion they sit on the stage (the chapter card top left
  // on a narrow screen, bottom left on a wide one). With reduced motion they
  // come under the photo, in the page flow, so they never cover the certificate.
  const cards = (
    <>
      <div
        ref={chapterRef}
        data-chapter-card
        className={
          reducedMotion
            ? "w-full lg:w-chapter-card-w"
            : "absolute left-4 right-12 top-4 lg:left-12 lg:right-auto lg:top-auto lg:bottom-24 lg:w-chapter-card-w"
        }
      >
        <ChapterCard
          label={`${chapterLabel} ${chapter.number}`}
          name={chapter.name}
          epigraph={howIWorkQuote}
          className="tilt-right-md relative"
        />
      </div>

      {/* The story card, pinned. */}
      <div
        ref={cardRef}
        data-story-card
        className={`tilt-left-md rounded-sm bg-paper p-6 text-ink shadow-paper lg:w-story-card-w ${
          reducedMotion
            ? "relative w-full"
            : "absolute bottom-16 left-4 right-12 lg:left-1/3 lg:right-auto"
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-stamp"
        >
          <span className="absolute left-1 top-1 block h-1 w-1 rounded-full bg-paper" />
        </div>
        <p className="font-typewriter text-caption tracking-label text-ink/80">
          {howIWorkCard.label}
        </p>
        <p className="mt-2 font-handwriting text-hand text-ink">{howIWorkCard.text}</p>
        <button
          type="button"
          onClick={() => setViewing(true)}
          className="mt-4 rounded-sm border border-ink px-4 py-2 font-typewriter text-small text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {certificateImage.buttonLabel}
        </button>
      </div>
    </>
  );

  return (
    <div
      ref={trackRef}
      data-board-track
      className={`relative w-full ${reducedMotion ? "" : "h-board-scroll"}`}
    >
      {/* The stage sticks to the top of the screen while the track scrolls past.
          Nothing above it may have overflow hidden/auto, or sticky stops working. */}
      <div
        ref={stageRef}
        data-board-stage
        className="sticky top-0 h-screen w-full overflow-hidden bg-void"
      >
        {/* The camera: fills the stage, is the size reference for the photo's
            box, and is what GSAP moves and grows (origin: its top left corner).
            The two cards are NOT inside it, so their text keeps its size. */}
        <div
          ref={cameraRef}
          data-board-camera
          className="absolute inset-0"
          style={{ containerType: "size" }}
        >
          <div
            data-board-box
            className="absolute"
            style={photoBox(reducedMotion ? board.stillFocusX : 50)}
          >
            <Image
              src="/story/rooms/room-board.webp"
              alt={boardImageAlt}
              fill
              sizes="100vw"
              loading="lazy"
              className="object-cover"
            />

            {/* The taped labels over the three columns (words only, so hidden
                from a screen reader like the Post-its). */}
            {boardColumns.map((name, index) => (
              <div
                key={name}
                aria-hidden="true"
                className={`${labelBox[index].tilt} absolute bg-paper/90 py-1 text-center font-handwriting text-hand font-bold text-ink shadow-card`}
                style={{ left: `${labelBox[index].left}%`, top: "6.9%", width: "10.3%" }}
              >
                {name}
              </div>
            ))}

            {/* The Post-it that moves: plain colour, no text. */}
            {/* `key`: the page first renders as "motion allowed" and GSAP puts the
                Post-it at the start; if the Visitor turns out to prefer reduced
                motion, React must start a fresh element, or GSAP's cleanup would
                put the old place back over the new one. */}
            <div
              key={reducedMotion ? "still" : "moving"}
              ref={sheetRef}
              data-board-sheet
              aria-hidden="true"
              className="tilt-left-sm absolute aspect-square -translate-x-1/2 -translate-y-1/2 bg-sticky-yellow shadow-card"
              style={{
                width: `${board.sheet.size}%`,
                left: `${sheetAt.x}%`,
                top: `${sheetAt.y}%`,
              }}
            />

            {/* The button over the yellow Post-it, where it lands in Done (the
                same named place as the last of `board.sheet.stops`). It is
                transparent, with a thin ring round it. It is at least 48px
                wide and high, hidden and `inert` until the Post-it has landed.
                It sits in the photo's layer, so it follows the Post-it when
                the camera moves, and it is under the two cards. */}
            <button
              ref={noteButtonRef}
              type="button"
              data-note-button
              inert={!reducedMotion && !landed}
              aria-label={stickyNote.buttonLabel}
              onClick={() => setReading(true)}
              className={`absolute aspect-square min-h-12 min-w-12 -translate-x-1/2 -translate-y-1/2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${reducedMotion ? "" : "invisible"}`}
              style={{
                left: `${board.sheet.stops[board.sheet.stops.length - 1].x}%`,
                top: `${board.sheet.stops[board.sheet.stops.length - 1].y}%`,
                width: `${board.sheet.size}%`,
              }}
            >
              <span
                ref={noteRingRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-sm border-2 border-paper shadow-card"
              />
            </button>

            {/* The certificate, written on the blank mat of the frame. On a
                narrow screen it is no wider than the screen. */}
            <div
              ref={certificateRef}
              data-certificate
              className="absolute -translate-x-1/2 text-center text-ink"
              style={{
                left: `${certificateBox.x}%`,
                top: `${certificateBox.top}%`,
                width: `min(${certificateBox.width}%, calc(100cqw - 2rem))`,
              }}
            >
              <h3 className="font-display text-cert-title tracking-cert">{certificate.title}</h3>
              <p className="mt-2 font-typewriter text-small text-ink/80">{certificate.event}</p>
              <p className="mt-2 font-typewriter text-small text-ink/80">{certificate.where}</p>
            </div>

            {/* The ink stamp: two lines, turned, printed into the paper. */}
            <p
              ref={stampRef}
              data-stamp
              className={`tilt-left-xl absolute flex h-seal-h w-seal-w -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-md border-4 border-stamp text-center font-typewriter uppercase text-stamp mix-blend-multiply ${reducedMotion ? "opacity-90" : ""}`}
              style={stampSpot}
            >
              <span className="block text-seal tracking-cert">{certificate.stamp[0]}</span>{" "}
              <span className="block text-seal-sm tracking-seal">{certificate.stamp[1]}</span>
            </p>
          </div>
        </div>

        <div className="vignette pointer-events-none absolute inset-0" />

        {!reducedMotion && cards}
      </div>
      <CertificateDialog open={viewing} onClose={() => setViewing(false)} />
      <NoteDialog
        open={reading}
        onClose={() => {
          setReading(false);
          // The browser gives the focus back too; this makes sure of it.
          noteButtonRef.current?.focus();
        }}
      />
      {reducedMotion && (
        <div className="flex flex-col items-center gap-6 px-4 py-12 lg:flex-row lg:items-start lg:justify-center">
          {cards}
        </div>
      )}
    </div>
  );
}
