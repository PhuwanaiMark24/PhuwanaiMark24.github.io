"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import { gallery } from "@/components/story/motion";
import { useModalDialog } from "@/components/story/useModalDialog";
import { closeLabel, galleryLabels, type ShelfFrame } from "@/content/story";

type PhotoGalleryDialogProps = {
  frame: ShelfFrame;
  open: boolean;
  reducedMotion: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// A small photo gallery in a native <dialog> (same hook as the certificate
// dialog: showModal(), Esc, Tab kept inside, page scroll locked, focus given
// back to the frame button that opened it). The body is only mounted while the
// dialog is open, so every opening starts again at the first photo.
export default function PhotoGalleryDialog({
  frame,
  open,
  reducedMotion,
  onClose,
}: PhotoGalleryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, open);

  return (
    <dialog
      ref={dialogRef}
      aria-label={frame.title}
      onClose={onClose}
      // A click on the dialog itself (the dark padding around the panel) closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto max-h-dvh w-full max-w-page overflow-y-auto bg-transparent p-4 text-ink backdrop:bg-void/70"
    >
      {open && (
        <GalleryBody
          key={frame.id}
          frame={frame}
          reducedMotion={reducedMotion}
          onCloseClick={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}

type GalleryBodyProps = {
  frame: ShelfFrame;
  reducedMotion: boolean;
  onCloseClick: () => void;
};

// The inside of the dialog. State: `index` is the photo being shown. Every photo
// is in the page, stacked; the one that is not shown is `invisible`. GSAP only
// plays the move between two photos and React's classes say who is shown, so
// when GSAP's context is reverted the page is already right.
function GalleryBody({ frame, reducedMotion, onCloseClick }: GalleryBodyProps) {
  const total = frame.photos.length;
  const [index, setIndex] = useState(0);
  const headerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  // The photo that was shown before this render, and the finger's start.
  const shownRef = useRef(0);
  const touchStartRef = useRef<number | null>(null);

  const go = (next: number) => setIndex(Math.min(total - 1, Math.max(0, next)));

  // Opening: the title and the photo fade in and rise a little, one after the
  // other. The elements are kept in variables first: GSAP reads them later.
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const header = headerRef.current;
    const viewer = viewerRef.current;
    if (!header || !viewer) return;
    const ctx = gsap.context(() => {
      gsap.set([header, viewer], { autoAlpha: 0, y: gallery.open.rise });
      gsap.to([header, viewer], {
        autoAlpha: 1,
        y: 0,
        duration: gallery.open.duration,
        stagger: gallery.open.stagger,
        ease: "power2.out",
      });
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  // Changing photo: the shown one slides out and fades, the new one comes in
  // from the other side (next: from the right, previous: from the left). It is
  // a layout effect so there is no frame between React's change and GSAP's
  // start. If the Visitor pushes a button while a move is playing, this effect's
  // cleanup reverts the old move, and the first thing the new run does is to
  // put the old photo in its end place, so moves never pile up.
  useLayoutEffect(() => {
    const previous = shownRef.current;
    shownRef.current = index;
    if (reducedMotion || previous === index) return;
    const slides = slideRefs.current;
    const leaving = slides[previous];
    const coming = slides[index];
    if (!leaving || !coming) return;
    const side = index > previous ? 1 : -1;
    const ctx = gsap.context(() => {
      gsap.set(leaving, { autoAlpha: 1, xPercent: 0 });
      gsap.set(coming, { autoAlpha: 0, xPercent: side * gallery.slideXPercent });
      gsap.to(leaving, {
        autoAlpha: 0,
        xPercent: -side * gallery.slideXPercent,
        duration: gallery.slideDuration,
        ease: "power2.inOut",
      });
      gsap.to(coming, {
        autoAlpha: 1,
        xPercent: 0,
        duration: gallery.slideDuration,
        ease: "power2.inOut",
      });
    });
    return () => ctx.revert();
  }, [index, reducedMotion]);

  // Load the next photo early so the move does not stutter.
  useEffect(() => {
    const next = frame.photos[index + 1];
    if (!next) return;
    const preload = new window.Image();
    preload.src = next.src;
  }, [frame, index]);

  const photo = frame.photos[index];

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    touchStartRef.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (start === null) return;
    const moved = event.clientX - start;
    // A swipe to the left shows the next photo, to the right the previous one.
    if (moved <= -gallery.swipePx) go(index + 1);
    else if (moved >= gallery.swipePx) go(index - 1);
  };

  const buttonLook =
    "flex h-12 w-12 items-center justify-center rounded-sm border border-ink text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink";

  return (
    <div
      className="rounded-sm bg-paper p-4 shadow-paper"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + 1);
        if (event.key === "ArrowLeft") go(index - 1);
      }}
    >
      {/* The title row sticks to the top of the dialog when it scrolls (a very
          short screen), so the close button is always on the screen. */}
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-paper">
        <div ref={headerRef}>
          <h2 className="font-display text-card-title text-ink">{frame.title}</h2>
          <p className="mt-1 font-typewriter text-small text-ink/80">{frame.intro}</p>
        </div>
        <button type="button" onClick={onCloseClick} aria-label={closeLabel} className={buttonLook}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {/* The viewer: the same paper as the panel, as high as the tallest photo
          may be. `touch-pan-y`
          leaves up and down to the page and gives left and right to the swipe. */}
      <div
        ref={viewerRef}
        data-gallery-viewer
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          touchStartRef.current = null;
        }}
        className="relative mt-4 h-gallery-h touch-pan-y select-none overflow-hidden bg-paper"
      >
        {frame.photos.map((item, position) => (
          <div
            key={item.src}
            ref={(element) => {
              slideRefs.current[position] = element;
            }}
            data-gallery-slide
            className={`absolute inset-0 flex items-center justify-center ${position === index ? "" : "invisible"}`}
          >
            <Image
              src={item.src}
              alt={item.alt}
              width={item.width}
              height={item.height}
              unoptimized
              draggable={false}
              className="h-auto max-h-full w-auto max-w-full border border-ink/20"
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label={galleryLabels.previous}
          className={buttonLook}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="flex flex-col items-center">
          <p aria-hidden="true" className="font-typewriter text-small text-ink">
            {index + 1} / {total}
          </p>
          <div className="flex">
            {frame.photos.map((item, position) => (
              <button
                key={item.src}
                type="button"
                onClick={() => go(position)}
                aria-label={galleryLabels.showPhoto(position, total)}
                aria-current={position === index ? "true" : undefined}
                className="flex h-12 w-12 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 w-2 rounded-full border border-ink ${position === index ? "bg-ink" : "bg-transparent"}`}
                />
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === total - 1}
          aria-label={galleryLabels.next}
          className={buttonLook}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      {/* Read out when the photo changes: "Photo 2 of 3." and the caption. */}
      <p
        aria-live="polite"
        aria-atomic="true"
        data-gallery-caption
        className="mt-2 min-h-6 text-center font-handwriting text-hand text-ink"
      >
        <span className="sr-only">{galleryLabels.position(index, total)}. </span>
        {photo.caption}
      </p>
    </div>
  );
}
