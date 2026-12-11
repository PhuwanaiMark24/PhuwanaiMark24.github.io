"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import { bookDialog } from "@/components/story/motion";
import { useModalDialog } from "@/components/story/useModalDialog";
import { book, closeLabel } from "@/content/story";

type BookDialogProps = {
  open: boolean;
  reducedMotion: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// The book behind the READING card, in a native <dialog> (the same hook as the
// certificate dialog and the photo gallery). The body is only mounted while the
// dialog is open, so the cover slides in again at every opening.
export default function BookDialog({ open, reducedMotion, onClose }: BookDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, open);

  return (
    <dialog
      ref={dialogRef}
      aria-label={book.dialogLabel}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto max-h-dvh w-full max-w-page overflow-y-auto bg-transparent p-4 text-ink backdrop:bg-void/70"
    >
      {open && (
        <BookBody reducedMotion={reducedMotion} onCloseClick={() => dialogRef.current?.close()} />
      )}
    </dialog>
  );
}

type BookBodyProps = {
  reducedMotion: boolean;
  onCloseClick: () => void;
};

// The inside of the dialog. The cover has two layers: the outer one rests at a
// small tilt (a CSS class, `rotate`), the inner one is what GSAP moves, so the
// two never fight over the same property.
function BookBody({ reducedMotion, onCloseClick }: BookBodyProps) {
  const coverRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (reducedMotion) return;
    // Keep the elements, not the refs, before handing anything to GSAP.
    const cover = coverRef.current;
    const words = wordsRef.current;
    if (!cover || !words) return;
    const lines = Array.from(words.querySelectorAll("[data-book-line]"));
    const ctx = gsap.context(() => {
      gsap.set(cover, { autoAlpha: 0, x: bookDialog.coverX, rotation: bookDialog.coverTurn });
      gsap.set(lines, { autoAlpha: 0, y: bookDialog.lines.rise });
      gsap.to(cover, {
        autoAlpha: 1,
        x: 0,
        rotation: 0,
        duration: bookDialog.coverDuration,
        ease: "power3.out",
      });
      gsap.to(lines, {
        autoAlpha: 1,
        y: 0,
        duration: bookDialog.lines.duration,
        stagger: bookDialog.lines.stagger,
        delay: bookDialog.lines.delay,
        ease: "power2.out",
      });
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div className="relative rounded-sm bg-paper p-6 shadow-paper">
      {/* A row with no height that sticks to the top of the dialog when it
          scrolls, so the close button is always on the screen. */}
      <div className="sticky top-4 z-10 -mt-2 flex h-0 justify-end">
        <button
          type="button"
          onClick={onCloseClick}
          aria-label={closeLabel}
          className="flex h-12 w-12 items-center justify-center rounded-sm border border-ink bg-paper text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-col items-center gap-6 pt-12 md:flex-row md:items-start md:pt-0">
        <div className="tilt-right-md w-fit max-w-full shrink-0 shadow-paper">
          <div ref={coverRef}>
            <Image
              src={book.src}
              alt={book.alt}
              width={book.width}
              height={book.height}
              unoptimized
              sizes="240px"
              className="h-auto max-h-book-cover-max-h w-auto max-w-book-cover-w"
            />
          </div>
        </div>
        <div ref={wordsRef} className="text-center md:pr-16 md:text-left">
          <p data-book-line className="font-typewriter text-caption tracking-label text-ink/80">
            {book.status}
          </p>
          <h2 data-book-line className="mt-2 font-display text-card-title text-ink">
            {book.title}
          </h2>
          <p data-book-line className="mt-2 font-handwriting text-hand text-ink">
            {book.author}
          </p>
          <p data-book-line className="mt-2 font-display text-h3 italic text-ink">
            {book.subtitle}
          </p>
          {/* The description: left aligned even on a phone, so it is easy to read. */}
          <div className="mt-6 space-y-4 text-left">
            {book.description.map((paragraph) => (
              <p key={paragraph} data-book-line className="text-body text-ink">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
