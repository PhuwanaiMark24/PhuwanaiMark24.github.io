"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import { useModalDialog } from "@/components/story/useModalDialog";
import { closeLabel, stickyNote } from "@/content/story";

type NoteDialogProps = {
  open: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// The Owner's note, in a native <dialog> (same hook as the certificate dialog:
// showModal(), Esc, Tab kept inside, page scroll locked). It looks like the
// yellow Post-it, in the same hand lettering as the other notes of scene 4. On
// a short screen the dialog scrolls inside itself, and the close button sticks
// to the top, so it is always on the screen.
export default function NoteDialog({ open, onClose }: NoteDialogProps) {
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
      <div className="tilt-left-sm relative rounded-sm bg-sticky-yellow p-6 shadow-paper">
        <div className="sticky top-4 z-10 -mt-2 flex h-0 justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={closeLabel}
            className="flex h-12 w-12 items-center justify-center rounded-sm border border-ink bg-paper text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="pt-12 font-handwriting text-hand-lg text-ink">{stickyNote.text}</p>
      </div>
    </dialog>
  );
}
