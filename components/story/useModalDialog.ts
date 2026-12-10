import { useEffect, type RefObject } from "react";

// Keeps a native <dialog> in step with `open` (used by the long-text dialog in
// scene 5 and the certificate dialog in scene 4).
// 1. Opens it with showModal() (the browser keeps Tab inside it, closes it on
//    Esc and makes the rest of the page unreachable) or closes it.
// 2. Locks the page scroll while it is open. It remembers what was there before
//    and puts exactly that back, so a lock made by the shell (the door is still
//    shut) is never undone from here.
export function useModalDialog(dialogRef: RefObject<HTMLDialogElement | null>, open: boolean) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [dialogRef, open]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [open]);
}
