"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { chapters } from "@/components/story/chapters";
import EntryDialog from "@/components/story/EntryDialog";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import { entriesShownAt, sky, skyPhaseAt } from "@/components/story/motion";
import {
  chapterLabel,
  skyImages,
  skyNightAlt,
  timePhases,
  timeline,
  whereIveBeenQuote,
} from "@/content/story";

type SceneFiveProps = {
  reducedMotion: boolean;
};

const chapter = chapters[5];

// Figma S5: the entries turn +1.5, -1.5, +1.5 degrees, each with its own tape.
// Short windows (see `short` in globals.css) use less height.
const tilts = ["tilt-right-md", "tilt-left-md", "tilt-right-md"];
const tapes = ["bg-sticky-yellow", "bg-sticky-blue", "bg-sticky-pink"];

// Scene 5: "Where I've been". A tall track (400vh) holds a stage that sticks to
// the screen. While the Visitor scrolls, the sky in the window changes from
// sunset to dusk to night (the photos fade over each other; the lights in the
// room are part of the night photo), the time badge changes, and the three
// timeline cards appear one by one. A card is a real button: it opens its long
// text in a dialog. With reduced motion: one still night photo, all cards there.
export default function SceneFive({ reducedMotion }: SceneFiveProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const duskRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  // State: what the scroll has reached. Changing it re-renders the badge text
  // and which cards can be reached with Tab. GSAP only calls these when the
  // value is different, so React renders only when something really changed.
  const [phase, setPhase] = useState(0);
  const [shown, setShown] = useState(0);
  // State: which card's long text is open (null = none).
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // With reduced motion nothing scrolls: it is always night, all cards there.
  const phaseNow = reducedMotion ? 2 : phase;
  const shownNow = reducedMotion ? timeline.length : shown;

  useEffect(() => {
    if (reducedMotion) return;
    // The shell registers ScrollTrigger too, but a child effect runs first.
    setupGsap();
    const ctx = gsap.context(() => {
      const list = listRef.current!;
      const cards = Array.from(list.querySelectorAll("[data-entry-card]"));
      const outlines = Array.from(list.querySelectorAll("[data-entry-outline]"));

      // The cards are hidden by an explicit `set` and shown by `to` with plain
      // numbers (not `from`), and they have no CSS transition on opacity or
      // transform: the same rule as the Polaroids in scene 1.
      gsap.set(cards, { opacity: 0, y: sky.fly });

      // One timeline over the whole track. `scrub` ties it to the scroll in both
      // directions, so scrolling back undoes it (no `once`). The positions are
      // shares of the track, from motion.ts.
      const timelineOfScene = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: sky.scrub,
          onUpdate: (self) => {
            setPhase(skyPhaseAt(self.progress));
            setShown(entriesShownAt(self.progress));
          },
        },
      });
      timelineOfScene.to(duskRef.current, { opacity: 1, duration: sky.dusk.duration }, sky.dusk.at);
      timelineOfScene.to(nightRef.current, { opacity: 1, duration: sky.night.duration }, sky.night.at);
      cards.forEach((card, index) => {
        const { at, duration } = sky.entries[index];
        timelineOfScene.to(card, { opacity: 1, y: 0, duration, ease: "power2.out" }, at);
        // The dashed outline "not yet" goes as its card comes.
        timelineOfScene.to(outlines[index], { opacity: 0, duration }, at);
      });
      // An empty step at time 1 makes the timeline last exactly 1, so its
      // progress is the scroll's progress.
      timelineOfScene.to({}, { duration: 0 }, 1);
    }, trackRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  // The dialog closed (button, Esc or a click outside): forget which card was
  // open and put the focus back on that card.
  function handleClose() {
    const index = openIndex;
    setOpenIndex(null);
    if (index === null) return;
    listRef.current?.querySelectorAll<HTMLButtonElement>("[data-entry-card]")[index]?.focus();
  }

  return (
    <>
      <div
        ref={trackRef}
        data-sky-track
        className={`relative w-full ${reducedMotion ? "h-screen" : "h-sky-scroll"}`}
      >
        {/* The stage sticks to the top of the screen while the track scrolls
            past. Nothing above it may have overflow hidden/auto, or sticky
            stops working. */}
        <div
          data-sky-stage
          className="sticky top-0 h-screen w-full overflow-hidden bg-void"
        >
          {/* The sky: sunset at the bottom, dusk and night fade in over it. */}
          {reducedMotion ? (
            <div data-sky-layer="night" className="absolute inset-0">
              <Image
                src={skyImages[2].src}
                alt={skyNightAlt}
                fill
                sizes="100vw"
                loading="lazy"
                className="object-cover"
              />
            </div>
          ) : (
            skyImages.map((image, index) => (
              <div
                key={image.src}
                ref={index === 1 ? duskRef : index === 2 ? nightRef : undefined}
                data-sky-layer={timePhases[index]}
                className={`absolute inset-0 ${index === 0 ? "" : "opacity-0"}`}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="100vw"
                  loading="lazy"
                  className="object-cover"
                />
              </div>
            ))
          )}

          <div className="vignette pointer-events-none absolute inset-0" />

          {/* The left column: the chapter card, then the three entries. It lets
              clicks through; only the cards take them. */}
          <div className="pointer-events-none absolute left-4 right-12 top-4 flex flex-col gap-4 short:gap-2 md:right-auto md:left-16 md:top-12 md:short:top-4">
            <div className="tilt-right-md relative w-full rounded-sm bg-paper p-6 text-ink shadow-paper md:w-chapter-card-w">
              <div
                aria-hidden="true"
                className="tilt-right-lg absolute -top-2 left-1/3 h-tape-h w-tape-w bg-tape"
              />
              <p className="font-typewriter text-caption tracking-label text-ink/60">
                {chapterLabel} {chapter.number}
              </p>
              <h2 className="mt-1 font-display text-card-title text-ink">{chapter.name}</h2>
              <p className="mt-2 font-display text-h3 italic text-ink">{whereIveBeenQuote}</p>
            </div>

            <ol ref={listRef} className="flex flex-col gap-4 short:gap-2">
              {timeline.map((entry, index) => {
                const visible = index < shownNow;
                return (
                  <li key={entry.title} className="relative w-full md:w-entry-w">
                    {/* The empty "not yet" slot: a dashed outline that the card covers. */}
                    {!reducedMotion && (
                      <div
                        aria-hidden="true"
                        data-entry-outline
                        className="absolute inset-0 hidden rounded-sm border-2 border-dashed border-paper/35 md:block"
                      />
                    )}
                    {/* A real button. Before its turn it is out of the Tab order
                        (tabIndex -1) and takes no clicks, but a screen reader can
                        still read it. */}
                    <button
                      type="button"
                      data-entry-card
                      aria-haspopup="dialog"
                      tabIndex={visible ? 0 : -1}
                      onClick={() => setOpenIndex(index)}
                      className={`relative top-0 block min-h-entry-h w-full cursor-pointer rounded-sm bg-paper p-4 text-left text-ink shadow-paper transition-lift hover:-top-1 hover:shadow-paper-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hover:top-0 ${tilts[index % tilts.length]} ${visible ? "pointer-events-auto" : "pointer-events-none"}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`tilt-right-lg absolute -top-2 left-1/3 h-tape-h w-tape-w ${tapes[index % tapes.length]}`}
                      />
                      <span className="block font-handwriting text-hand font-bold text-ink/60">
                        {entry.date}
                      </span>
                      <span className="mt-1 block font-display text-entry-title text-ink">
                        {entry.title}
                      </span>
                      {/* On a short window the summary is kept for screen readers only
                          (short:sr-only): the cards would not fit above the skip link. */}
                      <span className="mt-1 block font-typewriter text-caption text-ink short:sr-only">
                        {entry.line}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <p
            data-time-badge
            // On a narrow window it sits above the skip link, not beside it.
            className="absolute bottom-16 right-8 md:bottom-6 flex h-badge-h w-badge-w items-center justify-center rounded-full bg-paper font-typewriter text-small text-ink shadow-paper"
          >
            {timePhases[phaseNow]}
          </p>
        </div>
      </div>

      <EntryDialog entries={timeline} openIndex={openIndex} onClose={handleClose} />
    </>
  );
}
