"use client";

import { useRef } from "react";
import Image from "next/image";
import { useModalDialog } from "@/components/story/useModalDialog";
import { certificateImage, closeLabel } from "@/content/story";

type CertificateDialogProps = {
  open: boolean;
  // Called when the dialog has closed, however it closed (button, Esc, click outside).
  onClose: () => void;
};

// The photo of the real certificate, large, in a native <dialog>. It works like
// the long-text dialog in scene 5 (same hook: showModal(), Esc, Tab kept inside,
// page scroll locked). The browser gives focus back to the button that opened it.
export default function CertificateDialog({ open, onClose }: CertificateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, open);

  return (
    <dialog
      ref={dialogRef}
      aria-label={certificateImage.dialogLabel}
      onClose={onClose}
      // A click on the dialog itself (the dark padding around the paper) closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto max-h-dvh w-full max-w-page overflow-y-auto bg-transparent p-4 text-ink backdrop:bg-void/70"
    >
      <div className="rounded-sm bg-paper p-4 shadow-paper">
        {/* Unoptimized on purpose: the file is already the size we show. */}
        <Image
          src={certificateImage.src}
          alt={certificateImage.alt}
          width={certificateImage.width}
          height={certificateImage.height}
          unoptimized
          sizes="100vw"
          className="mx-auto h-auto max-h-cert-photo-h w-auto max-w-full"
        />
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="sticky bottom-0 mt-4 rounded-sm border border-ink bg-paper px-4 py-2 font-typewriter text-small text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {closeLabel}
        </button>
      </div>
    </dialog>
  );
}
