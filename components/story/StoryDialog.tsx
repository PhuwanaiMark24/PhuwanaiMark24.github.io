"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import { story, storyFramesToLoad } from "@/components/story/motion";
import { useModalDialog } from "@/components/story/useModalDialog";

type StoryFrame = { src: string; width: number; height: number; desc: string };

type StoryLabels = {
  story: string;
  close: string;
  back: string;
  pause: string;
  play: string;
  previous: string;
  next: string;
  show: (index: number, total: number) => string;
  scene: (index: number, total: number) => string;
};

type StoryDialogProps = {
  frames: StoryFrame[];
  // The closing quote, one string per line.
  quote: string[];
  labels: StoryLabels;
  open: boolean;
  // The Visitor showed interest in the controller: fetch the first pictures.
  warm: boolean;
  reducedMotion: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, the end).
  onClose: () => void;
};

// The game story: a full screen native <dialog> (showModal gives Tab kept
// inside, Esc, an inert page behind, and focus given back). It is opened by the
// ring on the controller in scene 3. The body is only mounted while it is open,
// so every opening starts again with the curtain and picture 1.
export default function StoryDialog({ frames, quote, labels, open, warm, reducedMotion, onClose }: StoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, open);

  // Interest shown: fetch the first pictures now, before the Visitor presses.
  useEffect(() => {
    if (!warm) return;
    const count = storyFramesToLoad({ warm, open: false, index: 0, count: frames.length });
    for (const frame of frames.slice(0, count)) {
      const preload = new window.Image();
      preload.src = frame.src;
    }
  }, [warm, frames]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={labels.story}
      onClose={onClose}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-void p-0 text-paper"
    >
      {open && (
        <StoryBody
          frames={frames}
          quote={quote}
          labels={labels}
          reducedMotion={reducedMotion}
          close={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}

type StoryBodyProps = {
  frames: StoryFrame[];
  quote: string[];
  labels: StoryLabels;
  reducedMotion: boolean;
  close: () => void;
};

const buttonLook =
  "flex h-12 w-12 items-center justify-center rounded-sm bg-void/70 text-paper hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40 disabled:hover:bg-void/70 disabled:hover:text-paper";

// A picture that shows once it is fetched. Until then it is clear, so the one
// under it stays in view. The CSS fade is on the <img>; GSAP moves its parents.
function StoryPicture({ frame }: { frame: StoryFrame }) {
  const [ready, setReady] = useState(false);
  return (
    <Image
      src={frame.src}
      alt=""
      width={frame.width}
      height={frame.height}
      unoptimized
      loading="eager"
      draggable={false}
      onLoad={() => setReady(true)}
      className={`h-full w-full object-contain transition-opacity duration-base ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}

// The inside. State: `index` is the picture shown, `started` is the curtain
// being open (the pictures play after it), `paused` is the Visitor's pause,
// `ended` is the quote on black. React's classes say which picture is shown;
// GSAP only plays the moves between them, so a reverted move leaves the page right.
function StoryBody({ frames, quote, labels, reducedMotion, close }: StoryBodyProps) {
  const total = frames.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(reducedMotion);
  const [ended, setEnded] = useState(false);
  const [peak, setPeak] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const curtainLeftRef = useRef<HTMLDivElement>(null);
  const curtainRightRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const zoomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shownRef = useRef(0);
  const touchStartRef = useRef<number | null>(null);
  const closeContextRef = useRef<gsap.Context | null>(null);

  // Pictures mounted (and so fetched): the one on screen and some ahead. It
  // never goes down, so a picture is not fetched twice.
  const want = storyFramesToLoad({ warm: true, open: true, index, count: total });
  // (React allows setting state while rendering, to keep a value derived from props.)
  if (want > peak) setPeak(want);
  const mounted = Math.max(peak, want);

  const go = (next: number) => {
    if (ended || next < 0) return;
    if (next >= total) setEnded(true);
    else setIndex(next);
  };

  // Opening: the black fades in, then the two curtain halves slide apart.
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const root = rootRef.current;
    const left = curtainLeftRef.current;
    const right = curtainRightRef.current;
    const dialog = root?.closest("dialog");
    if (!root || !left || !right || !dialog) return;
    const ctx = gsap.context(() => {
      gsap.set(dialog, { opacity: 0 });
      gsap.set([left, right], { xPercent: 0 });
      const tl = gsap.timeline({ onComplete: () => setStarted(true) });
      tl.to(dialog, { opacity: 1, duration: story.fadeInSeconds });
      tl.to(left, { xPercent: -100, duration: story.curtain.seconds, ease: story.curtain.ease });
      tl.to(right, { xPercent: 100, duration: story.curtain.seconds, ease: story.curtain.ease }, "<");
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  // Autoplay: after the curtain, every picture rests and the next one comes.
  // Any press of a control changes `index` (or `paused`), which starts the
  // count again from that picture.
  useEffect(() => {
    if (reducedMotion || !started || paused || ended) return;
    const timer = window.setTimeout(
      () => go(index + 1),
      (story.holdSeconds + story.crossSeconds) * 1000,
    );
    return () => window.clearTimeout(timer);
    // `go` is rebuilt on every render and only reads `index` and `ended`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused, started, ended, reducedMotion, total]);

  // Changing picture: the new one fades in over the old one, which goes when it
  // is covered. A layout effect, so there is no frame between React and GSAP.
  useLayoutEffect(() => {
    const previous = shownRef.current;
    shownRef.current = index;
    if (reducedMotion || previous === index) return;
    const leaving = slideRefs.current[previous];
    const coming = slideRefs.current[index];
    if (!leaving || !coming) return;
    const ctx = gsap.context(() => {
      gsap.set(leaving, { autoAlpha: 1, zIndex: 1 });
      gsap.set(coming, { autoAlpha: 0, zIndex: 2 });
      gsap.to(coming, { autoAlpha: 1, duration: story.crossSeconds, ease: "power1.inOut" });
      gsap.set(leaving, { autoAlpha: 0, delay: story.crossSeconds });
    });
    return () => ctx.revert();
  }, [index, reducedMotion]);

  // The slow camera: the picture on screen grows a little. It is stopped (not
  // reverted) when the picture changes, so the old one keeps its size while it fades.
  useLayoutEffect(() => {
    if (reducedMotion || !started || ended) return;
    const zoom = zoomRefs.current[index];
    if (!zoom) return;
    const ctx = gsap.context(() => {
      gsap.set(zoom, { scale: 1 });
      gsap.to(zoom, { scale: story.zoom, duration: story.holdSeconds + story.crossSeconds, ease: "none" });
    });
    return () => ctx.kill();
  }, [index, started, ended, reducedMotion]);

  // The end: the picture fades to black, the quote comes line by line and rests,
  // then the whole dialog fades out and closes.
  useLayoutEffect(() => {
    if (!ended || reducedMotion) return;
    const root = rootRef.current;
    const layer = layerRef.current;
    const dialog = root?.closest("dialog");
    const lines = root ? Array.from(root.querySelectorAll<HTMLElement>("[data-story-line]")) : [];
    if (!root || !layer || !dialog || lines.length < 2) return;
    const ctx = gsap.context(() => {
      gsap.set(lines, { autoAlpha: 0, y: story.end.lineRise });
      const tl = gsap.timeline({ onComplete: close });
      tl.to(layer, { autoAlpha: 0, duration: story.end.pictureFadeSeconds });
      tl.to(lines[0], { autoAlpha: 1, y: 0, duration: story.end.lineSeconds, ease: "power2.out" });
      tl.to(lines[1], { autoAlpha: 1, y: 0, duration: story.end.lineSeconds, ease: "power2.out" }, `>+${story.end.pauseSeconds}`);
      tl.to(dialog, { opacity: 0, duration: story.end.outSeconds }, `>+${story.end.restSeconds}`);
    });
    return () => ctx.revert();
    // `close` only reaches the dialog element when it is called.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, reducedMotion]);

  // Closing before the end: a short fade, no quote.
  const closeNow = () => {
    const dialog = rootRef.current?.closest("dialog");
    if (reducedMotion || !dialog) {
      close();
      return;
    }
    closeContextRef.current?.revert();
    closeContextRef.current = gsap.context(() => {
      gsap.to(dialog, { opacity: 0, duration: story.closeSeconds, onComplete: close });
    });
  };
  useEffect(() => () => closeContextRef.current?.revert(), []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") go(index + 1);
    else if (event.key === "ArrowLeft") go(index - 1);
    else if (event.key === " " && !reducedMotion && !ended && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      setPaused((before) => !before);
    }
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    touchStartRef.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (start === null) return;
    const moved = event.clientX - start;
    // A swipe to the left shows the next picture, to the right the previous one.
    if (moved <= -story.swipePx) go(index + 1);
    else if (moved >= story.swipePx) go(index - 1);
  };

  const stripes = Array.from({ length: story.curtain.stripes }, (_, position) => position);

  return (
    <div
      ref={rootRef}
      data-story-root
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        touchStartRef.current = null;
      }}
      className="absolute inset-0 touch-pan-y select-none bg-void"
    >
      {/* The pictures, stacked. Always whole (object-contain), never cropped. */}
      <div
        ref={layerRef}
        aria-hidden="true"
        data-story-pictures
        className={`absolute inset-0 ${ended && reducedMotion ? "invisible" : ""}`}
      >
        {frames.map((frame, position) => (
          <div
            key={frame.src}
            ref={(element) => {
              slideRefs.current[position] = element;
            }}
            data-story-frame
            className={`absolute inset-0 ${position === index ? "" : "invisible"}`}
          >
            <div
              ref={(element) => {
                zoomRefs.current[position] = element;
              }}
              className="h-full w-full"
            >
              {position < mounted && <StoryPicture frame={frame} />}
            </div>
          </div>
        ))}
      </div>

      {/* The story in words: a list, and the picture shown is read out. */}
      <div className="sr-only">
        <ol data-story-words>
          {frames.map((frame) => (
            <li key={frame.src}>{frame.desc}</li>
          ))}
        </ol>
        <p aria-live="polite" aria-atomic="true" data-story-live>
          {labels.scene(index, total)}. {frames[index].desc}
        </p>
      </div>

      {ended ? (
        <>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 pl-6 pr-6 text-center md:px-12">
            {quote.map((line) => (
              <p key={line} data-story-line className="max-w-prose font-display text-h1 text-paper md:text-quote">
                {line}
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={closeNow}
            className="absolute bottom-6 left-1/2 flex min-h-12 min-w-12 -translate-x-1/2 items-center gap-2 rounded-sm bg-void/70 px-4 py-2 font-typewriter text-small text-paper hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {labels.back}
          </button>
        </>
      ) : (
        <div className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label={labels.previous}
              className={buttonLook}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            {!reducedMotion && (
              <button
                type="button"
                autoFocus
                onClick={() => setPaused((before) => !before)}
                aria-label={paused ? labels.play : labels.pause}
                aria-pressed={paused}
                className={buttonLook}
              >
                {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              autoFocus={reducedMotion}
              onClick={() => go(index + 1)}
              aria-label={labels.next}
              className={buttonLook}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
          {/* The dots are on a wide screen only: 11 buttons of 48 px do not fit
              a phone, which has the swipe and the counter. */}
          <div className="hidden md:flex">
            {frames.map((frame, position) => (
              <button
                key={frame.src}
                type="button"
                onClick={() => setIndex(position)}
                aria-label={labels.show(position, total)}
                aria-current={position === index ? "true" : undefined}
                className="flex h-12 w-12 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 w-2 rounded-full border border-paper ${position === index ? "bg-paper" : "bg-transparent"}`}
                />
              </button>
            ))}
          </div>
          <p aria-hidden="true" data-story-counter className="rounded-sm bg-void/70 px-2 py-1 font-typewriter text-small text-paper">
            {index + 1} / {total}
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={closeNow}
        aria-label={labels.close}
        className={`absolute right-4 top-4 z-10 ${buttonLook}`}
      >
        <X size={20} aria-hidden="true" />
      </button>

      {/* The curtain: two halves, closed at the start, then slid to the sides.
          Narrow stripes in two tones of one token, no gradient. */}
      {!reducedMotion && !started && (
        <>
          {(["left", "right"] as const).map((side) => (
            <div
              key={side}
              ref={side === "left" ? curtainLeftRef : curtainRightRef}
              data-story-curtain={side}
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 z-20 flex h-full w-1/2 ${side === "left" ? "left-0" : "right-0"}`}
            >
              {stripes.map((position) => (
                <div key={position} className={`h-full flex-1 ${position % 2 === 0 ? "bg-stamp" : "bg-stamp/70"}`} />
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
