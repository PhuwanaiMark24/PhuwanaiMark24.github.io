"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { gsap } from "@/components/story/gsap-setup";
import { noteSignature } from "@/components/story/motion";
import { useModalDialog } from "@/components/story/useModalDialog";
import { closeLabel, stickyNote } from "@/content/story";

type NoteDialogProps = {
  open: boolean;
  reducedMotion: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// The Owner's note, in a native <dialog> (same hook as the certificate dialog:
// showModal(), Esc, Tab kept inside, page scroll locked). It looks like the
// yellow Post-it, in the same hand lettering as the other notes of scene 4. On
// a short screen the dialog scrolls inside itself, and the close button sticks
// to the top, so it is always on the screen. The body is only mounted while the
// dialog is open, so the signature fades in again at every opening.
export default function NoteDialog({ open, reducedMotion, onClose }: NoteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, open);

  return (
    <dialog
      ref={dialogRef}
      aria-label={stickyNote.dialogLabel}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto max-h-dvh w-full max-w-prose overflow-y-auto bg-transparent p-4 text-ink backdrop:bg-void/70"
    >
      {open && <NoteBody reducedMotion={reducedMotion} onCloseClick={() => dialogRef.current?.close()} />}
    </dialog>
  );
}

type NoteBodyProps = {
  reducedMotion: boolean;
  onCloseClick: () => void;
};

// The inside. The signature is a transparent picture, right aligned like the end
// of a letter, with no frame, no background and no shadow. `mix-blend-multiply`
// lets the paper's yellow show through the ink. It fades in after the words.
function NoteBody({ reducedMotion, onCloseClick }: NoteBodyProps) {
  const signatureRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (reducedMotion) return;
    // Keep the element, not the ref, before handing anything to GSAP.
    const signature = signatureRef.current;
    if (!signature) return;
    // Fail-safe: a second after it should be whole, show it whole.
    const failSafe = window.setTimeout(
      () => void gsap.set(signature, { autoAlpha: 1 }),
      (noteSignature.delay + noteSignature.seconds + 1) * 1000,
    );
    const ctx = gsap.context(() => {
      gsap.set(signature, { autoAlpha: 0 });
      gsap.to(signature, {
        autoAlpha: 1,
        duration: noteSignature.seconds,
        delay: noteSignature.delay,
        ease: "power1.out",
      });
    });
    return () => {
      window.clearTimeout(failSafe);
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <div className="tilt-left-sm relative rounded-sm bg-sticky-yellow p-6 shadow-paper">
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
      <p className="pt-12 font-handwriting text-hand-lg text-ink">{stickyNote.text}</p>
      <div ref={signatureRef} data-note-signature className="ml-auto mt-4 w-1/2 md:w-1/3">
        <Image
          src={stickyNote.signature.src}
          alt={stickyNote.signature.alt}
          width={stickyNote.signature.width}
          height={stickyNote.signature.height}
          unoptimized
          sizes="240px"
          className="h-auto w-full mix-blend-multiply"
        />
      </div>
    </div>
  );
}
