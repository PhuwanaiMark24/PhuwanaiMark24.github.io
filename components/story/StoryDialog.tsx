"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import { story, storyFramesToLoad, typeStepSeconds } from "@/components/story/motion";
import { useModalDialog } from "@/components/story/useModalDialog";

// A piece of a caption and how it is drawn (see parseCaption in content/story.ts).
type CaptionSegment = { text: string; style: "normal" | "strong" | "light" };
// `caption` is the plain sentence (for the screen reader), `segments` the same
// sentence cut into styled pieces (for the eyes).
type StoryFrame = {
  src: string;
  width: number;
  height: number;
  desc: string;
  caption: string;
  segments: CaptionSegment[];
};

type StoryLabels = {
  story: string;
  close: string;
  back: string;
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
  "flex h-12 w-12 items-center justify-center rounded-sm bg-void/70 text-paper hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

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

// How each kind of piece looks. Only fonts and sizes the project already has:
// normal is the typewriter font; strong is the serif heading font (Instrument
// Serif has one weight, so it is made stronger by SIZE, never by a fake bold),
// larger; light is the typewriter font smaller and a little fainter (a colour
// with alpha, because GSAP owns the opacity of each letter).
const segmentLook = {
  normal: "",
  strong: "font-display text-entry-title",
  light: "text-small text-on-accent/80 md:text-body",
};

// One caption cut into words (each an inline-block, so a line never breaks in
// the middle of a word) and letters (one span each, for the typing). A word can
// hold letters of two styles ("*dawn*,"), so the style is on each letter. A
// space takes the style of the letters on both sides if they agree. The whole
// plate is aria-hidden: a screen reader gets the sentence once, from the live
// region.
function TypedText({ segments }: { segments: CaptionSegment[] }) {
  const letters = segments.flatMap((segment) =>
    Array.from(segment.text).map((letter) => ({ letter, style: segment.style })),
  );
  const words: { letter: string; style: CaptionSegment["style"] }[][] = [[]];
  const spaces: CaptionSegment["style"][] = [];
  letters.forEach((item, place) => {
    if (item.letter === " ") {
      const before = letters[place - 1]?.style;
      const after = letters[place + 1]?.style;
      spaces.push(before !== undefined && before === after ? before : "normal");
      words.push([]);
    } else {
      words[words.length - 1].push(item);
    }
  });
  return (
    <>
      {words.map((word, position) => (
        <Fragment key={position}>
          {position > 0 && <span className={segmentLook[spaces[position - 1]]}> </span>}
          <span className="inline-block whitespace-nowrap">
            {word.map((item, place) => (
              <span key={place} data-char className={segmentLook[item.style] || undefined}>
                {item.letter}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </>
  );
}

// The inside. State: `index` is the picture shown, `started` is the curtain
// being open (presses count after it), `ended` is the quote on black,
// `captionDone` is the picture whose caption is whole (the 10 second count
// starts then), `quoteDone` is the quote whole (then a press closes it).
// React's classes say which picture and caption are shown; GSAP only plays the
// moves between them, so a reverted move leaves the page right.
function StoryBody({ frames, quote, labels, reducedMotion, close }: StoryBodyProps) {
  const total = frames.length;
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(reducedMotion);
  const [ended, setEnded] = useState(false);
  const [quoteDone, setQuoteDone] = useState(reducedMotion);
  const [captionDone, setCaptionDone] = useState<number | null>(null);
  const [hidden, setHidden] = useState(() => document.hidden);
  const [peak, setPeak] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const advanceRef = useRef<HTMLButtonElement>(null);
  const curtainLeftRef = useRef<HTMLDivElement>(null);
  const curtainRightRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const zoomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const captionRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const shownRef = useRef(0);
  const touchStartRef = useRef<number | null>(null);
  const swipedRef = useRef(false);
  // Non-zero (a timer id) for a moment after a press: presses in it do nothing.
  const lockedRef = useRef(0);
  const closeContextRef = useRef<gsap.Context | null>(null);

  // Pictures mounted (and so fetched): the one on screen and some ahead. It
  // never goes down, so a picture is not fetched twice.
  const want = storyFramesToLoad({ warm: true, open: true, index, count: total });
  // (React allows setting state while rendering, to keep a value derived from props.)
  if (want > peak) setPeak(want);
  const mounted = Math.max(peak, want);

  // Go to picture `next` (any direction). Past the last one is the quote.
  const go = (next: number) => {
    if (ended || next < 0) return;
    setCaptionDone(null);
    if (next >= total) setEnded(true);
    else setIndex(next);
  };
  // One press of the stage: the next picture, and on the quote, close (once
  // line 2 is whole). Nothing while the curtain opens, and not twice in a row.
  const advance = () => {
    if (!started) return;
    if (lockedRef.current) return;
    lockedRef.current = window.setTimeout(() => {
      lockedRef.current = 0;
    }, story.clickDebounceMs);
    if (ended) {
      if (quoteDone) closeNow();
      return;
    }
    go(index + 1);
  };

  // Watch the tab: while it is in the background nothing counts down.
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  // The stacking order (the bug of ticket 27): the cross fade gives the pictures
  // a z-index of 1 or 2. The pictures layer is its own stack (z-0 isolate), so
  // those numbers stay inside it and can never rise over the stage button (z-10),
  // the captions and the counter (z-10), the close button (z-30), or the curtain (z-20).

  // Opening: the black fades in, then the two curtain halves slide apart.
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const root = rootRef.current;
    const left = curtainLeftRef.current;
    const right = curtainRightRef.current;
    const dialog = root?.closest("dialog");
    if (!root || !left || !right || !dialog) return;
    let failSafe = 0;
    const ctx = gsap.context(() => {
      gsap.set(dialog, { opacity: 0 });
      gsap.set([left, right], { xPercent: 0 });
      const tl = gsap.timeline({ onComplete: () => setStarted(true) });
      // Fail-safe: if the opening never reports it is done, show everything
      // anyway a second after it should have finished. Cleared on cleanup.
      failSafe = window.setTimeout(() => {
        gsap.set(dialog, { opacity: 1 });
        setStarted(true);
      }, (story.fadeInSeconds + story.curtain.seconds + 1) * 1000);
      tl.to(dialog, { opacity: 1, duration: story.fadeInSeconds });
      tl.to(left, { xPercent: -100, duration: story.curtain.seconds, ease: story.curtain.ease });
      tl.to(right, { xPercent: 100, duration: story.curtain.seconds, ease: story.curtain.ease }, "<");
    });
    return () => {
      window.clearTimeout(failSafe);
      ctx.revert();
    };
  }, [reducedMotion]);

  // When the curtain is open the stage button has the focus, so Enter and Space work at once.
  useEffect(() => {
    if (started) advanceRef.current?.focus();
  }, [started]);

  // The count to the next picture: starts when the caption is whole, starts
  // again after any press (the index changes) and while the tab is hidden it
  // does not run. Never with reduced motion (the Visitor decides the pace).
  useEffect(() => {
    if (reducedMotion || !started || ended || hidden || captionDone !== index) return;
    const timer = window.setTimeout(() => go(index + 1), story.autoAdvanceSec * 1000);
    return () => window.clearTimeout(timer);
    // `go` is rebuilt on every render and only reads `index` and `ended`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, captionDone, started, ended, hidden, reducedMotion, total]);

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

  // The caption: the old one goes quickly, the new one comes a little after
  // the picture starts to change, then types in letter by letter. When the last
  // letter is in, the count to the next picture can start. (With reduced motion
  // it is just there, whole.) Everything is in one context: leaving the picture
  // (a press, Esc, Strict Mode) reverts it, which kills every tween of this
  // caption and clears the hidden letters.
  const captionShownRef = useRef(0);
  useLayoutEffect(() => {
    if (reducedMotion || !started || ended) return;
    const previous = captionShownRef.current;
    captionShownRef.current = index;
    const coming = captionRefs.current[index];
    const leaving = previous === index ? null : captionRefs.current[previous];
    if (!coming) return;
    // Keep the elements, not the refs, before handing anything to GSAP.
    const letters = Array.from(coming.querySelectorAll<HTMLElement>("[data-char]"));
    // Fail-safe: a second after the typing should be over, show the whole sentence.
    const failSafe = window.setTimeout(
      () => {
        gsap.set([coming, ...letters], { autoAlpha: 1, y: 0 });
        setCaptionDone(index);
      },
      (story.caption.delaySeconds + story.caption.typeMaxSec + 1) * 1000,
    );
    const ctx = gsap.context(() => {
      if (leaving) {
        gsap.set(leaving, { autoAlpha: 1 });
        gsap.to(leaving, { autoAlpha: 0, duration: story.caption.outSeconds });
      }
      gsap.set(coming, { autoAlpha: 0, y: story.caption.rise });
      gsap.set(letters, { autoAlpha: 0 });
      gsap.to(coming, {
        autoAlpha: 1,
        y: 0,
        duration: story.caption.plateSeconds,
        delay: story.caption.delaySeconds - story.caption.plateSeconds / 2,
        ease: "power2.out",
      });
      gsap.to(letters, {
        autoAlpha: 1,
        duration: story.caption.charFadeSec,
        stagger: typeStepSeconds(letters.length),
        delay: story.caption.delaySeconds,
        ease: "none",
        onComplete: () => setCaptionDone(index),
      });
    });
    return () => {
      window.clearTimeout(failSafe);
      ctx.revert();
    };
  }, [index, started, ended, reducedMotion]);

  // The slow camera: the picture on screen grows a little. It is stopped (not
  // reverted) when the picture changes, so the old one keeps its size while it fades.
  useLayoutEffect(() => {
    if (reducedMotion || !started || ended) return;
    const zoom = zoomRefs.current[index];
    if (!zoom) return;
    const ctx = gsap.context(() => {
      gsap.set(zoom, { scale: 1 });
      gsap.to(zoom, { scale: story.zoom, duration: story.zoomSeconds, ease: "none" });
    });
    return () => ctx.kill();
  }, [index, started, ended, reducedMotion]);

  // The end: the picture fades to black, the quote comes line by line and rests,
  // then the whole dialog fades out and closes. A press after line 2 is whole closes it at once.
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
      tl.to(
        lines[1],
        { autoAlpha: 1, y: 0, duration: story.end.lineSeconds, ease: "power2.out", onComplete: () => setQuoteDone(true) },
        `>+${story.end.pauseSeconds}`,
      );
      tl.to(dialog, { opacity: 0, duration: story.end.outSeconds }, `>+${story.end.restSeconds}`);
    });
    return () => ctx.revert();
    // `close` only reaches the dialog element when it is called.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, reducedMotion]);

  // Closing before the end (or a press on the finished quote): a short fade, no quote.
  function closeNow() {
    const dialog = rootRef.current?.closest("dialog");
    if (reducedMotion || !dialog) {
      close();
      return;
    }
    closeContextRef.current?.revert();
    closeContextRef.current = gsap.context(() => {
      gsap.to(dialog, { opacity: 0, duration: story.closeSeconds, onComplete: close });
    });
  }
  useEffect(
    () => () => {
      closeContextRef.current?.revert();
      window.clearTimeout(lockedRef.current);
    },
    [],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") go(index + 1);
    else if (event.key === "ArrowLeft") go(index - 1);
    else if ((event.key === " " || event.key === "Enter") && !(event.target instanceof HTMLButtonElement)) {
      // A button does its own Enter and Space; anywhere else they press the stage.
      event.preventDefault();
      advance();
    }
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    touchStartRef.current = event.clientX;
    swipedRef.current = false;
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (start === null) return;
    const moved = event.clientX - start;
    // A swipe to the left shows the next picture, to the right the previous one.
    // The click that follows a swipe must not press the stage as well.
    if (moved <= -story.swipePx) {
      swipedRef.current = true;
      go(index + 1);
    } else if (moved >= story.swipePx) {
      swipedRef.current = true;
      go(index - 1);
    }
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
        className={`absolute inset-0 z-0 isolate ${ended && reducedMotion ? "invisible" : ""}`}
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

      {/* The whole stage is one button: a press goes to the next picture (on the
          quote, closes). The close button, the dots and the caption are above it. */}
      <button
        ref={advanceRef}
        type="button"
        data-story-advance
        onClick={() => {
          if (swipedRef.current) {
            swipedRef.current = false;
            return;
          }
          advance();
        }}
        aria-label={labels.next}
        aria-hidden={ended ? true : undefined}
        tabIndex={ended ? -1 : undefined}
        className="absolute inset-0 z-10 h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      />

      {/* The story in words: a list, and the picture shown is read out. */}
      <div className="sr-only">
        <ol data-story-words>
          {frames.map((frame) => (
            <li key={frame.src}>{frame.desc}</li>
          ))}
        </ol>
        <p aria-live="polite" aria-atomic="true" data-story-live>
          {labels.scene(index, total)}. {frames[index].caption}
        </p>
      </div>

      {ended ? (
        <>
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 pl-6 pr-6 text-center md:px-12">
            {quote.map((line) => (
              <p key={line} data-story-line className="max-w-prose font-display text-h1 text-paper md:text-quote">
                {line}
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={closeNow}
            className="absolute bottom-6 left-1/2 z-10 flex min-h-12 min-w-12 -translate-x-1/2 items-center gap-2 rounded-sm bg-void/70 px-4 py-2 font-typewriter text-small text-paper hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {labels.back}
          </button>
        </>
      ) : (
        <>
          {/* The captions, one on top of the other; React says which is shown.
              Bottom and centre, above the dots, on a plain dark plate so it
              reads on a bright picture. On a phone held upright it falls in the
              black bar under the picture. The words are real text. Until the
              curtain is open (`started`) every caption is hidden: the first one
              used to be in view as the curtain opened, then the caption effect
              hid it and played it again, so "At dawn" showed twice. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex justify-center px-6">
            <div className="relative grid w-full max-w-sm justify-items-center md:max-w-md">
              {frames.map((frame, position) => (
                <p
                  key={frame.src}
                  ref={(element) => {
                    captionRefs.current[position] = element;
                  }}
                  data-story-caption
                  aria-hidden="true"
                  className={`col-start-1 row-start-1 rounded-sm bg-void/70 px-4 py-2 text-center font-typewriter text-body text-on-accent md:text-h3 ${position === index && started ? "" : "invisible"}`}
                >
                  <TypedText segments={frame.segments} />
                </p>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex items-center justify-center gap-4">
            <div className="pointer-events-auto hidden md:flex">
              {frames.map((frame, position) => (
                <button
                  key={frame.src}
                  type="button"
                  onClick={() => go(position)}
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
        </>
      )}

      <button
        type="button"
        onClick={closeNow}
        aria-label={labels.close}
        className={`absolute right-4 top-4 z-30 ${buttonLook}`}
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
