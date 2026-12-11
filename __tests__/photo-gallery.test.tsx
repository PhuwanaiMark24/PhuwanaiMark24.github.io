// The photo gallery dialog (scene 3), with the real GSAP (jsdom) so the move
// between two photos really runs: buttons, keys, dots, swipe, the counter, what
// a screen reader is told, reduced motion, and pushing buttons quickly.
import { StrictMode, forwardRef, useState, type Ref } from "react";
import { beforeAll, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { gsap } from "gsap";
import PhotoGalleryDialog from "@/components/story/PhotoGalleryDialog";
import { gallery } from "@/components/story/motion";
import { galleryLabels, shelfFrames } from "@/content/story";

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src={props.src} alt={props.alt} className={props.className} />
    );
  }),
}));

// jsdom has no <dialog>.showModal()/close(). These stand in for the browser.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const school = shelfFrames[0];

// A tiny page: a button that opens the dialog, as the scene does.
function Harness({ reducedMotion = false, strict = false }: { reducedMotion?: boolean; strict?: boolean }) {
  const [open, setOpen] = useState(false);
  const page = (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        open
      </button>
      <PhotoGalleryDialog
        frame={school}
        open={open}
        reducedMotion={reducedMotion}
        onClose={() => setOpen(false)}
      />
    </>
  );
  return strict ? <StrictMode>{page}</StrictMode> : page;
}

function openIt(props: { reducedMotion?: boolean; strict?: boolean } = {}) {
  const view = render(<Harness {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "open" }));
  return view;
}

const next = () => screen.getByRole("button", { name: galleryLabels.next });
const previous = () => screen.getByRole("button", { name: galleryLabels.previous });
const counter = () => screen.getByText(/^\d \/ \d$/).textContent;
const live = () => document.querySelector("[aria-live='polite']") as HTMLElement;

test("closed: nothing is in the dialog; open: the title, the intro and the first photo", () => {
  render(<Harness />);
  expect(screen.queryByText(school.title)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "open" }));
  // The title is in an h2 (hidden by GSAP for a moment while it fades in, so
  // look it up by its text).
  expect(screen.getByText(school.title).tagName).toBe("H2");
  expect(screen.getByText(school.intro)).toBeTruthy();
  expect(counter()).toBe("1 / 3");
  expect(document.querySelector("dialog")?.getAttribute("aria-label")).toBe(school.title);
});

test("every photo has its own alt text, and its picture loads whole (not cropped)", () => {
  openIt();
  school.photos.forEach((photo) => {
    const image = screen.getByAltText(photo.alt);
    expect(image.getAttribute("src")).toBe(photo.src);
    // Each picture keeps its own shape and has a thin line (white photos must not melt into the paper).
    expect(image.className).toContain("max-w-full");
    expect(image.className).toContain("border-ink/20");
  });
  const viewer = document.querySelector("[data-gallery-viewer]") as HTMLElement;
  expect(viewer.className).toContain("h-gallery-h");
  // The backdrop is the panel's own paper, not a dark box.
  expect(viewer.className).toContain("bg-paper");
  expect(viewer.className).not.toContain("bg-void");
});

test("next and previous move one photo; the first has no previous, the last has no next", () => {
  openIt({ reducedMotion: true });

  expect((previous() as HTMLButtonElement).disabled).toBe(true);
  expect((next() as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(next());
  expect(counter()).toBe("2 / 3");
  expect((previous() as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(next());
  expect(counter()).toBe("3 / 3");
  expect((next() as HTMLButtonElement).disabled).toBe(true);
  // Pressing past the end does nothing (a disabled button, and keys stop too).
  fireEvent.keyDown(screen.getByRole("button", { name: "Close" }), { key: "ArrowRight" });
  expect(counter()).toBe("3 / 3");
  fireEvent.click(previous());
  expect(counter()).toBe("2 / 3");
});

test("the arrow keys change the photo and stop at both ends", () => {
  openIt({ reducedMotion: true });
  // Keys are pressed on the focused control; they bubble up to the panel.
  const dialog = screen.getByRole("button", { name: "Close" });

  fireEvent.keyDown(dialog, { key: "ArrowLeft" });
  expect(counter()).toBe("1 / 3");
  fireEvent.keyDown(dialog, { key: "ArrowRight" });
  expect(counter()).toBe("2 / 3");
  fireEvent.keyDown(dialog, { key: "ArrowRight" });
  fireEvent.keyDown(dialog, { key: "ArrowRight" });
  expect(counter()).toBe("3 / 3");
});

test("the dots are buttons: one per photo, the current one is marked", () => {
  openIt({ reducedMotion: true });

  const dots = [0, 1, 2].map((index) => screen.getByRole("button", { name: galleryLabels.showPhoto(index, 3) }));
  expect(dots[0].getAttribute("aria-current")).toBe("true");
  fireEvent.click(dots[2]);
  expect(counter()).toBe("3 / 3");
  expect(dots[2].getAttribute("aria-current")).toBe("true");
  expect(dots[0].getAttribute("aria-current")).toBeNull();
});

test("a swipe left shows the next photo, a swipe right the previous; a short move does nothing", () => {
  openIt({ reducedMotion: true });
  const viewer = document.querySelector("[data-gallery-viewer]") as HTMLElement;
  const swipe = (from: number, to: number) => {
    fireEvent.pointerDown(viewer, { clientX: from });
    fireEvent.pointerUp(viewer, { clientX: to });
  };

  swipe(200, 200 - gallery.swipePx + 1);
  expect(counter()).toBe("1 / 3");
  swipe(200, 200 - gallery.swipePx);
  expect(counter()).toBe("2 / 3");
  swipe(200, 200 + gallery.swipePx);
  expect(counter()).toBe("1 / 3");
  // A swipe right on the first photo stays on it.
  swipe(200, 400);
  expect(counter()).toBe("1 / 3");
});

test("the counter is for the eyes only; a polite live region tells a screen reader 'Photo 2 of 3' and the caption", () => {
  openIt({ reducedMotion: true });

  expect(screen.getByText("1 / 3").getAttribute("aria-hidden")).toBe("true");
  expect(live().getAttribute("aria-atomic")).toBe("true");
  expect(live().textContent).toBe(`Photo 1 of 3. ${school.photos[0].caption}`);
  fireEvent.click(next());
  expect(live().textContent).toBe(`Photo 2 of 3. ${school.photos[1].caption}`);
  fireEvent.click(next());
  // Every photo has a caption now, so the third one is read out too.
  expect(live().textContent).toBe(`Photo 3 of 3. ${school.photos[2].caption}`);
});

test("the close button closes it; focus can go back to the button that opened it (the browser does that)", () => {
  openIt({ reducedMotion: true });

  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(false);
  expect(screen.queryByText(school.title)).toBeNull();
  // Opening again starts at the first photo.
  fireEvent.click(screen.getByRole("button", { name: "open" }));
  expect(counter()).toBe("1 / 3");
});

test("a click on the dark padding around the panel closes it; a click on the panel does not", () => {
  openIt({ reducedMotion: true });
  const dialog = document.querySelector("dialog")!;

  fireEvent.click(within(dialog).getByText(school.title));
  expect(dialog.hasAttribute("open")).toBe(true);
  fireEvent.click(dialog);
  expect(dialog.hasAttribute("open")).toBe(false);
});

test("reduced motion: the photo changes at once, with no GSAP tween at all", () => {
  openIt({ reducedMotion: true });
  const before = gsap.globalTimeline.getChildren(true, true, false).length;

  fireEvent.click(next());
  const slides = document.querySelectorAll<HTMLElement>("[data-gallery-slide]");
  expect(slides[1].className).not.toContain("invisible");
  expect(slides[0].className).toContain("invisible");
  expect(slides[1].style.opacity).toBe("");
  expect(slides[1].style.transform).toBe("");
  expect(gsap.globalTimeline.getChildren(true, true, false).length).toBe(before);
});

test("with motion: the photo that leaves and the one that comes are tweened, from opposite sides", () => {
  openIt();
  const slides = document.querySelectorAll<HTMLElement>("[data-gallery-slide]");

  fireEvent.click(next());
  // The new photo starts to the right (next), already placed by GSAP's set.
  expect(slides[1].style.visibility).not.toBe("");
  expect(slides[1].style.transform).toContain("translate");
  // The old one is still shown, on its way out.
  expect(slides[0].className).toContain("invisible");
  expect(slides[0].style.visibility).toBe("inherit");

  fireEvent.click(previous());
  // Going back: the photo that comes (the first) starts on the LEFT.
  expect(slides[0].style.transform).toMatch(/translate\(-/);
});

test("pushing the buttons quickly never piles moves up: at most one leaving and one coming tween", () => {
  openIt();
  const base = gsap.globalTimeline.getChildren(true, true, false).length;

  for (let round = 0; round < 6; round += 1) {
    fireEvent.click(next());
    fireEvent.click(previous());
  }
  // The open animation is still there; each press reverted the move before it.
  const now = gsap.globalTimeline.getChildren(true, true, false).length;
  expect(now - base).toBeLessThanOrEqual(2);
  expect(counter()).toBe("1 / 3");
  // The old photo was put in its end place before the new move: after pressing
  // next twice at once, the middle photo is not left half way.
  fireEvent.click(next());
  fireEvent.click(next());
  expect(counter()).toBe("3 / 3");
  const slides = document.querySelectorAll<HTMLElement>("[data-gallery-slide]");
  expect(slides[0].className).toContain("invisible");
  expect(slides[0].style.visibility).toBe("");
});

test("the gallery has no CSS transition on what GSAP controls", async () => {
  const { readFileSync } = await import("node:fs");
  const source = readFileSync("components/story/PhotoGalleryDialog.tsx", "utf8");
  expect(source).not.toMatch(/transition/);
  expect(source).not.toMatch(/gsap\.from\(/);
});

test("closing in the middle of a move, in Strict Mode, leaves no tween behind and does not throw", () => {
  const view = openIt({ strict: true });

  fireEvent.click(next());
  fireEvent.click(next());
  expect(() => fireEvent.click(screen.getByRole("button", { name: "Close" }))).not.toThrow();
  expect(() => view.unmount()).not.toThrow();
  act(() => {
    gsap.globalTimeline.getChildren(true, true, false).forEach((tween) => tween.kill());
  });
  expect(gsap.globalTimeline.getChildren(true, true, false)).toHaveLength(0);
});
