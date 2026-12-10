"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SkipForward } from "lucide-react";
import { gsap, setupGsap } from "@/components/story/gsap-setup";
import {
  shelfLayerTimes,
  shelfVh,
  stained,
  stainedFrameFullAt,
  stainedFramesToLoad,
  stainedQuoteAt,
  stainedSkipTop,
  stainedTotalVh,
} from "@/components/story/motion";

type StainedFrame = { src: string; width: number; height: number; desc: string };

type StainedStoryProps = {
  // The pictures in story order (content/story.ts).
  frames: StainedFrame[];
  // The closing quote, one string per line.
  quote: string[];
  labels: { skip: string; story: string };
  reducedMotion: boolean;
  // Told when the layer starts or stops covering the shelf, so the shelf can be
  // made inert (no Tab, no click) while it is covered.
  onCoveringChange?: (covering: boolean) => void;
};

// The picture box. A picture is 16:9. On a screen wider than that it covers the
// stage (the top and bottom may be cut); on a narrower one (a phone held
// upright) it is as wide as the screen and whole, with dark bars above and
// below, so nobody is cut off. Both come from one rule: the box is as high as
// the picture would be, but never higher than the stage.
function pictureBox(frame: StainedFrame) {
  return {
    width: "100cqw",
    height: `min(100cqh, calc(100cqw * ${frame.height} / ${frame.width}))`,
    top: "50%",
    transform: "translateY(-50%)",
  };
}

// A picture that is only shown once it has been fetched. Until then it is
// clear, so the picture under it stays in view and the screen is never empty.
// The fade-in is CSS on the <img> itself; GSAP moves its parents, never the <img>.
function StainedPicture({ frame }: { frame: StainedFrame }) {
  const [ready, setReady] = useState(false);
  return (
    <Image
      src={frame.src}
      alt=""
      width={frame.width}
      height={frame.height}
      unoptimized
      loading="eager"
      onLoad={() => setReady(true)}
      className={`h-full w-full object-cover transition-opacity duration-base ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}

// Scene 3, the game story: a layer on top of the shelf stage. It is dark, holds
// the stained glass pictures one over the other, and a closing quote. The shelf
// scene scrolls it (one scrubbed timeline with its own ScrollTrigger on the same
// track, so nothing is pinned twice). The pictures are decoration (empty alt);
// the same story is a list in words, outside the layer, which a screen reader can
// always read. With reduced motion it is one still picture and the quote.
export default function StainedStory({ frames, quote, labels, reducedMotion, onCoveringChange }: StainedStoryProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  // State: how many pictures are mounted. It only grows, and changes only when
  // the number changes, not on every scroll step.
  const [loaded, setLoaded] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    // Keep the elements, not the refs (React sets refs to null before cleanup).
    const layer = layerRef.current;
    if (!layer) return;
    const track = layer.closest<HTMLElement>("[data-shelf-track]") ?? layer.parentElement;
    const dim = layer.querySelector<HTMLElement>("[data-stained-dim]");
    const lines = Array.from(layer.querySelectorAll<HTMLElement>("[data-stained-line]"));
    const pictures = Array.from(layer.querySelectorAll<HTMLElement>("[data-stained-frame]"));
    const zooms = Array.from(layer.querySelectorAll<HTMLElement>("[data-stained-zoom]"));
    if (!track || !dim || lines.length === 0 || pictures.length === 0) return;
    const count = pictures.length;
    setupGsap();
    let mounted = 0;
    let covering = false;
    const ctx = gsap.context(() => {
      const unit = () => layer.clientHeight / 100; // px in one vh of the stage
      const total = stainedTotalVh(count);
      const lead = stained.preloadVh;
      const quoteAt = stainedQuoteAt(count);

      // Start state, by `set` (not CSS). `autoAlpha` is opacity plus
      // `visibility: hidden` at 0, so a hidden layer cannot be focused or clicked.
      gsap.set(layer, { autoAlpha: 0 });
      gsap.set(pictures.slice(1), { autoAlpha: 0 });
      gsap.set(zooms, { scale: 1 });
      gsap.set(dim, { opacity: 0 });
      gsap.set(lines, { autoAlpha: 0, y: stained.quote.rise });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: track,
          // From `preloadVh` before the layer starts to the end of its fade-out.
          start: () => `top+=${Math.round((shelfLayerTimes(count).start * shelfVh - lead) * unit())} top`,
          end: () => `top+=${Math.round(shelfLayerTimes(count).end * shelfVh * unit())} top`,
          scrub: stained.scrub,
          invalidateOnRefresh: true,
          // Scroll position, not the smoothed animation: which pictures to fetch.
          onUpdate: (self) => load(self.progress),
          onRefresh: (self) => load(self.progress),
        },
      });
      function load(progress: number) {
        const next = stainedFramesToLoad(progress * (lead + total) - lead, count);
        if (next > mounted) {
          mounted = next;
          setLoaded(next);
        }
      }
      // The layer is "covering" while it is anywhere between its first and last
      // moment (the smoothed animation, so it matches what the eye sees).
      tl.eventCallback("onUpdate", () => {
        const now = tl.time() > lead && tl.time() < lead + total;
        if (now !== covering) {
          covering = now;
          onCoveringChange?.(now);
        }
      });

      tl.to(layer, { autoAlpha: 1, duration: stained.enterVh }, lead);
      pictures.forEach((picture, index) => {
        const full = lead + stainedFrameFullAt(index);
        // A picture fades in over the one before, then the one two back goes
        // (at most three are stacked, so the screen stays cheap to paint).
        if (index > 0) tl.to(picture, { autoAlpha: 1, duration: stained.crossVh }, full - stained.crossVh);
        if (index > 1) tl.set(pictures[index - 2], { autoAlpha: 0 }, full);
        // The slow camera: from the moment it starts to show until the next one covers it.
        const from = index === 0 ? lead : full - stained.crossVh;
        const to = index === count - 1 ? lead + quoteAt + stained.quote.totalVh : full + stained.holdVh + stained.crossVh;
        tl.to(zooms[index], { scale: stained.zoom, duration: to - from }, from);
      });
      // The closing quote.
      tl.to(dim, { opacity: stained.quote.dim, duration: stained.quote.dimVh }, lead + quoteAt);
      tl.to(
        lines[0],
        { autoAlpha: 1, y: 0, duration: stained.quote.lineVh, ease: "power2.out" },
        lead + quoteAt + stained.quote.line1At,
      );
      tl.to(
        lines[1],
        { autoAlpha: 1, y: 0, duration: stained.quote.lineVh, ease: "power2.out" },
        lead + quoteAt + stained.quote.line2At,
      );
      // The way out: the layer fades and shows the shelf.
      tl.to(layer, { autoAlpha: 0, duration: stained.exitVh }, lead + total - stained.exitVh);
      // An empty step makes the timeline last exactly as long as the scroll.
      tl.to({}, { duration: 0 }, lead + total);
    }, layer);
    return () => {
      ctx.revert();
      if (covering) onCoveringChange?.(false);
    };
  }, [reducedMotion, onCoveringChange]);

  function skip() {
    const layer = layerRef.current;
    const track = layer?.closest<HTMLElement>("[data-shelf-track]");
    if (!layer || !track) return;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: stainedSkipTop(trackTop, layer.clientHeight, frames.length),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  // The story in words: always readable, never inside the layer (a hidden layer
  // is hidden from a screen reader too).
  const words = (
    <section aria-label={labels.story} data-stained-words className="sr-only">
      <h3>{labels.story}</h3>
      <ol>
        {frames.map((frame) => (
          <li key={frame.src}>{frame.desc}</li>
        ))}
      </ol>
      <p>{quote.join(" ")}</p>
    </section>
  );

  if (reducedMotion) {
    // One still picture (the last) with the quote on it. No other picture is fetched.
    const last = frames[frames.length - 1];
    return (
      <div data-stained-still className="relative mx-auto w-full max-w-page">
        <div
          className="relative w-full overflow-hidden bg-void"
          style={{ aspectRatio: `${last.width} / ${last.height}` }}
        >
          <Image
            src={last.src}
            alt=""
            width={last.width}
            height={last.height}
            unoptimized
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-void/50" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-4 text-center">
            {quote.map((line) => (
              <p key={line} aria-hidden="true" className="font-display text-h2 text-paper text-shadow-image md:text-display-sm">
                {line}
              </p>
            ))}
          </div>
        </div>
        {words}
      </div>
    );
  }

  return (
    <>
      <div ref={layerRef} data-stained-layer className="absolute inset-0 bg-void">
        <div aria-hidden="true" className="absolute inset-0">
          <div className="absolute" style={pictureBox(frames[0])}>
            {frames.map((frame, index) => (
              <div key={frame.src} data-stained-frame className="absolute inset-0">
                <div data-stained-zoom className="h-full w-full">
                  {index < loaded && <StainedPicture frame={frame} />}
                </div>
              </div>
            ))}
          </div>
          <div className="vignette pointer-events-none absolute inset-0" />
          <div data-stained-dim className="pointer-events-none absolute inset-0 bg-void" />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-6 pl-6 pr-12 text-center md:px-12">
            {quote.map((line) => (
              <p
                key={line}
                data-stained-line
                className="max-w-prose font-display text-h1 text-paper text-shadow-image md:text-quote"
              >
                {line}
              </p>
            ))}
          </div>
        </div>
        <button
          type="button"
          data-stained-skip
          onClick={skip}
          aria-label={labels.skip}
          className="absolute left-4 top-4 flex min-h-12 min-w-12 items-center gap-2 rounded-sm bg-void/80 px-4 py-2 font-typewriter text-small text-paper shadow-paper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <SkipForward size={16} aria-hidden="true" />
          {labels.skip}
        </button>
      </div>
      {words}
    </>
  );
}
