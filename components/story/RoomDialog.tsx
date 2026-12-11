"use client";

import Image from "next/image";
import { ExternalLink, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { gsap } from "@/components/story/gsap-setup";
import { roomDialog } from "@/components/story/motion";
import { useModalDialog } from "@/components/story/useModalDialog";
import { closeLabel, viewCodeAriaLabel, viewCodeLabel } from "@/content/story";

type Room = {
  title: string;
  long: string;
  image: { src: string; width: number; height: number };
  // No address: no link is shown.
  codeUrl?: string;
};

type RoomDialogProps = {
  room: Room | null; // the room that is open, or null when the dialog is closed
  reducedMotion: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// The details of one project room in a native <dialog> (same hook as the
// other dialogs: showModal(), Esc, Tab kept inside, page scroll locked, and the
// browser gives the focus back to the room that was pressed). The body only
// exists while it is open, so every opening starts again.
export default function RoomDialog({ room, reducedMotion, onClose }: RoomDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, room !== null);

  return (
    <dialog
      ref={dialogRef}
      aria-label={room?.title}
      onClose={onClose}
      // A click on the dialog itself (the padding round the paper) closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      // The rooms layer round it ignores the pointer; the dialog takes it back.
      className="pointer-events-auto m-auto max-h-dvh w-full max-w-prose overflow-y-auto bg-transparent p-4 text-ink backdrop:bg-void/70"
    >
      {room && (
        <RoomBody
          room={room}
          reducedMotion={reducedMotion}
          onCloseClick={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}

type RoomBodyProps = {
  room: Room;
  reducedMotion: boolean;
  onCloseClick: () => void;
};

// The paper: the close button first (so it takes the focus when the dialog
// opens), then the name, the picture (in colour, thin border, never taller than
// --spacing-room-photo-h) and the long text. The dialog scrolls if it is too tall.
// Effect: the paper rises and fades in with GSAP (a context, reverted when it closes).
function RoomBody({ room, reducedMotion, onCloseClick }: RoomBodyProps) {
  const paperRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const paper = paperRef.current!;
    const close = closeRef.current!;
    const ctx = gsap.context(() => {
      // The paper is hidden (visibility too) by this effect, which runs before
      // the dialog opens, so the browser cannot focus the close button yet. The
      // tween gives it the focus on its first update, after the paper is shown.
      let focused = false;
      gsap.set(paper, { autoAlpha: 0, y: roomDialog.fly });
      gsap.to(paper, {
        autoAlpha: 1,
        y: 0,
        duration: roomDialog.duration,
        ease: "power2.out",
        onUpdate: () => {
          if (focused) return;
          focused = true;
          close.focus();
        },
      });
    }, paper);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={paperRef} data-room-dialog className="rounded-sm bg-paper p-6 shadow-paper">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-paper">
        <h2 className="font-display text-entry-title text-ink">{room.title}</h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onCloseClick}
          aria-label={closeLabel}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-ink text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-4 flex justify-center">
        <Image
          src={room.image.src}
          alt=""
          width={room.image.width}
          height={room.image.height}
          className="h-auto max-h-room-photo-h w-auto max-w-full border border-ink/20 object-contain"
        />
      </div>
      <p className="mt-4 font-typewriter text-small text-ink">
        {room.long}
      </p>
      {room.codeUrl && (
        <a
          href={room.codeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={viewCodeAriaLabel(room.title)}
          className="mt-4 inline-flex min-h-12 items-center gap-2 font-typewriter text-small text-ink underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {viewCodeLabel}
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
