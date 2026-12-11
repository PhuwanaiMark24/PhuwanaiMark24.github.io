// A note that the Visitor left the story for the details page, kept for this
// tab only. When the story page mounts again (the browser's Back button, or the
// link on the details page) it finds the note, and starts again from the very
// first screen instead of treating the scroll position the browser put back as a
// place to stay at. The note is used up once.
const key = "story-left-for-details";

export function markLeft() {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    // Storage can be blocked. Then the story falls back to the old behaviour.
  }
}

// A page that came back from the browser's back/forward cache still holds the
// old state (an open lamp, an overlay). It is loaded again from scratch.
export function reloadPage() {
  window.location.reload();
}

export function takeLeft() {
  try {
    const left = sessionStorage.getItem(key) === "1";
    sessionStorage.removeItem(key);
    return left;
  } catch {
    return false;
  }
}
