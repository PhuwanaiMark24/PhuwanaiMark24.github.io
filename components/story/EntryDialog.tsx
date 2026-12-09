"use client";

import { useEffect, useRef } from "react";
import { closeLabel } from "@/content/story";

type Entry = { date: string; title: string; long: string };

type EntryDialogProps = {
  entries: Entry[];
  // Which entry is open, or null when the dialog is closed.
  openIndex: number | null;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// The long text of a timeline entry in a native <dialog>. When it is opened
// with showModal() the browser does the hard parts: it keeps the Tab key inside
// the dialog, closes it on Esc and makes the rest of the page unreachable.
// All three long texts are in the page all the time (the two that are not open
// are `hidden`), and the scene hands in the same copy as the /skip page.
export default function EntryDialog({ entries, openIndex, onClose }: EntryDialogProps) {
  // Ref: a handle to the real <dialog> element, so we can call its methods.
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Effect: when openIndex changes, open or close the real dialog to match.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openIndex !== null && !dialog.open) dialog.showModal();
    if (openIndex === null && dialog.open) dialog.close();
  }, [openIndex]);

  // Effect: lock the page scroll while the dialog is open. It remembers what
  // was there before and puts exactly that back, so a lock made by the shell
  // (the door is still shut) is never undone from here.
  useEffect(() => {
    if (openIndex === null) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [openIndex]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={openIndex === null ? undefined : `entry-title-${openIndex}`}
      onClose={onClose}
      // A click on the dialog itself (the dark padding around the paper) closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto max-h-full w-full max-w-prose bg-transparent p-4 text-ink backdrop:bg-void/70"
    >
      <div className="rounded-sm bg-paper p-6 shadow-paper">
        {entries.map((entry, index) => (
          <div key={entry.title} data-entry-panel hidden={index !== openIndex}>
            <p className="font-handwriting text-hand font-bold text-ink/60">{entry.date}</p>
            <h2 id={`entry-title-${index}`} className="mt-1 font-display text-entry-title text-ink">
              {entry.title}
            </h2>
            <p className="mt-4 font-typewriter text-small text-ink">{entry.long}</p>
          </div>
        ))}
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="mt-6 rounded-sm border border-ink px-4 py-2 font-typewriter text-small text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {closeLabel}
        </button>
      </div>
    </dialog>
  );
}
