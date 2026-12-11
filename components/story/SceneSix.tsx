"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { chapters } from "@/components/story/chapters";
import LetterForm from "@/components/story/LetterForm";
import { gsap } from "@/components/story/gsap-setup";
import { lamp, lampCameraShift, lampPhoto } from "@/components/story/motion";
import { site } from "@/content/site";
import {
  chapterLabel,
  contactLabel,
  contactQuote,
  lampHint,
  lampImageAlt,
  lampLabel,
  resumeLabel,
  storyContact,
} from "@/content/story";

type SceneSixProps = {
  reducedMotion: boolean;
  // Told when the letter can be reached (the lamp was pressed and the light has
  // come) and again if that stops being true. The shell uses it to allow leaving
  // by scrolling past the end only after the lamp.
  onLetterOpen?: (open: boolean) => void;
};

const chapter = chapters[6];

// The photo's box, in the photo's own shape and at least as big as the stage
// (like object-cover). Because it has the photo's shape, a place given as a %
// of the photo (the lamp) is the same place on any window. It is sized from the
// stage layer below (`container-type: size`), which fills the whole scene, so
// it still fits when the scene grows taller than one screen. `panX` says which
// part stays in view when the window is narrower than the photo.
const photoBox = {
  width: `max(100cqw, calc(100cqh * ${lampPhoto.width} / ${lampPhoto.height}))`,
  aspectRatio: `${lampPhoto.width} / ${lampPhoto.height}`,
  left: `${lamp.panX}%`,
  top: "50%",
  transform: `translate(-${lamp.panX}%, -50%)`,
};

// Where the lamp is, as % of the photo.
const lampSpot = { left: `${lamp.center.x}%`, top: `${lamp.center.y}%` };

const outline =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

// Scene 6: "Let's talk." The room starts dark (the night photo under a black
// layer). A real button over the lamp turns the light on: the black fades, the
// lamp photo fades in, light blooms from the lamp and the letter slides in. If
// the Visitor does nothing, the light turns on by itself after a while. It
// goes one way only. Before the light the letter is `inert` (no Tab, no screen
// reader). With reduced motion the light is already on and the letter is there.
export default function SceneSix({ reducedMotion, onLetterOpen }: SceneSixProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const lampWrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const letterRef = useRef<HTMLElement>(null);
  const tagRef = useRef<HTMLAnchorElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Ref: should the focus go to the heading when the light turns on? (A press
  // says yes. The timer says yes only if the Visitor is already on the lamp.)
  const moveFocusRef = useRef(false);

  // State: has the light been turned on? Changing it re-renders the scene: the
  // letter stops being inert and the lamp button goes out of reach.
  const [lit, setLit] = useState(false);
  // State: can the letter be reached yet? It is the same moment the letter
  // starts to appear (`lamp.letter.at` seconds after the light), so Tab never
  // lands on something that cannot be seen. With reduced motion: from the start.
  const [open, setOpen] = useState(false);
  const openNow = reducedMotion || open;

  function handlePress() {
    moveFocusRef.current = true;
    setLit(true);
  }

  // Effect 1, while the room is dark: the ring breathes, and a timer turns the
  // light on when the lamp has been in view for `autoOnSeconds`. The cleanup
  // stops all of it (it also runs when `lit` becomes true).
  useEffect(() => {
    if (reducedMotion || lit) return;
    const ctx = gsap.context(() => {
      gsap.to(ringRef.current, {
        opacity: lamp.ring.low,
        duration: lamp.ring.seconds,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, stageRef);

    let timer: ReturnType<typeof setTimeout> | undefined;
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined" && lampWrapRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries[entries.length - 1].isIntersecting;
          clearTimeout(timer);
          timer = undefined;
          if (!visible) return;
          timer = setTimeout(() => {
            // The Visitor did not press: only follow the focus if they are
            // already on the lamp with the keyboard.
            moveFocusRef.current = lampWrapRef.current?.contains(document.activeElement) ?? false;
            setLit(true);
          }, lamp.autoOnSeconds * 1000);
        },
        { threshold: lamp.inViewShare },
      );
      observer.observe(lampWrapRef.current);
    }

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
      ctx.revert();
    };
  }, [reducedMotion, lit]);

  // Effect 2, the moment the light turns on (once): play the sequence. The
  // light comes (black layer goes, lamp photo and bloom come), the camera pushes
  // in on the lamp, then the letter appears where the lamp now is. Things are
  // hidden by an explicit `set` or by their start class, and shown by `to` with
  // plain numbers (never `from`), and none has a CSS transition: the same rule
  // as scenes 1 and 5.
  useEffect(() => {
    if (reducedMotion || !lit) return;
    // The letter can be reached when it starts to appear.
    const timer = setTimeout(() => setOpen(true), lamp.letter.at * 1000);

    const ctx = gsap.context(() => {
      // Measure before anything moves: the scene, the photo's box and the lamp,
      // in px inside the scene. The camera grows around the lamp.
      const room = cameraRef.current!.getBoundingClientRect();
      const box = boxRef.current!.getBoundingClientRect();
      const spot = lampWrapRef.current!.getBoundingClientRect();
      const origin = { x: spot.x + spot.width / 2 - room.x, y: spot.y + spot.height / 2 - room.y };
      const shift = lampCameraShift({
        stage: { width: room.width, height: room.height },
        box: { left: box.x - room.x, top: box.y - room.y, width: box.width, height: box.height },
        lamp: origin,
        scale: lamp.zoom.scale,
      });

      gsap.set(cameraRef.current, { transformOrigin: `${origin.x}px ${origin.y}px` });
      gsap.set(bloomRef.current, { opacity: 0, scale: lamp.bloom.from });
      gsap.set(letterRef.current, { opacity: 0, y: lamp.letter.rise, scale: lamp.letter.from });
      gsap.set(tagRef.current, { y: -lamp.tag.drop });

      // The lit room grows out of the lamp as a circle (clip-path), while the
      // black goes. The circle is removed when it has grown (clearProps), so
      // nothing is left on the photo; a revert removes it too.
      const at = `${lamp.center.x}% ${lamp.center.y}%`;
      gsap.set(photoRef.current, { clipPath: `circle(0% at ${at})` });
      gsap.to(dimRef.current, { opacity: 0, duration: lamp.reveal.seconds, ease: lamp.reveal.ease });
      gsap.to(photoRef.current, {
        opacity: 1,
        clipPath: `circle(${lamp.reveal.radius}% at ${at})`,
        duration: lamp.reveal.seconds,
        ease: lamp.reveal.ease,
        clearProps: "clipPath",
      });
      gsap.to(lampWrapRef.current, { opacity: 0, duration: lamp.hintFade, ease: "none" });
      gsap.to(bloomRef.current, {
        opacity: 1,
        scale: 1,
        duration: lamp.bloom.duration,
        delay: lamp.bloom.at,
        ease: "power2.out",
      });
      gsap.to(cameraRef.current, {
        scale: lamp.zoom.scale,
        x: shift.x,
        y: shift.y,
        duration: lamp.zoom.duration,
        delay: lamp.zoom.at,
        ease: "power2.inOut",
      });
      gsap.to(letterRef.current, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: lamp.letter.duration,
        delay: lamp.letter.at,
        ease: "power2.out",
      });
      gsap.to(tagRef.current, {
        y: 0,
        duration: lamp.tag.duration,
        delay: lamp.letter.at + lamp.letter.duration,
        ease: "bounce.out",
      });
    }, stageRef);
    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, [reducedMotion, lit]);

  // Tell the shell whether the letter can be reached (the same `openNow` that
  // makes the letter stop being inert). On the way out it says "no".
  useEffect(() => {
    onLetterOpen?.(openNow);
    return () => onLetterOpen?.(false);
  }, [openNow, onLetterOpen]);

  // Effect 3: the letter can be reached now. After a press (or when the Visitor
  // was already on the lamp) the focus goes to its heading.
  useEffect(() => {
    if (open && moveFocusRef.current) headingRef.current?.focus({ preventScroll: true });
  }, [open]);

  const githubLabel = site.githubUrl.replace("https://", "");

  return (
    // The scene is a one-cell grid: the room and the letter sit in the same
    // cell. The cell is as tall as the taller of the two, so a long letter makes
    // the scene tall. Nothing here may have overflow hidden/auto/scroll, or the
    // sticky room stops sticking.
    <div ref={stageRef} data-lamp-stage className="relative grid w-full bg-void">
      {/* The room: always one screen tall and stuck to the top while the letter
          scrolls over it, so the lamp never moves. It clips the grown picture
          (overflow hidden is fine HERE: it is the sticky element itself). */}
      <div
        data-lamp-room
        className="sticky top-0 col-start-1 row-start-1 h-screen self-start overflow-hidden"
      >
        {/* The camera. This layer fills the room, is the size reference for the
            photo's box, and is what GSAP grows around the lamp. The letter is NOT
            inside it, so the letter's text keeps its size. */}
        <div
          ref={cameraRef}
          data-lamp-camera
          className="absolute inset-0"
          style={{ containerType: "size" }}
        >
          <div ref={boxRef} className="absolute" style={photoBox}>
            {/* Dark room: the night photo (lamp off). With reduced motion it is not
                needed. The same room as the lit one, so only the lit one has an alt. */}
            {!reducedMotion && (
              <Image
                src="/story/rooms/room-4-night.webp"
                alt=""
                fill
                sizes="100vw"
                loading="lazy"
                className="object-cover"
              />
            )}
            {/* Lit room. It is in the page from the start (lazy) so it is loaded
                by the time the Visitor presses the lamp. */}
            <div
              ref={photoRef}
              data-lamp-photo
              className={`absolute inset-0 ${reducedMotion ? "" : "opacity-0"}`}
            >
              <Image
                src="/story/rooms/room-5-lamp.webp"
                alt={lampImageAlt}
                fill
                sizes="100vw"
                loading="lazy"
                className="object-cover"
              />
            </div>
            {/* The black layer that makes the room dark. */}
            {!reducedMotion && (
              <div
                ref={dimRef}
                data-lamp-dim
                className="absolute inset-0 bg-void"
                style={{ opacity: lamp.offDim }}
              />
            )}
            {/* The light blooming from the lamp (gradient exception E4). The outer
                box places and centres it; the inner one is what GSAP grows. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2"
              style={{ ...lampSpot, width: `${lamp.bloom.size}%` }}
            >
              <div
                ref={bloomRef}
                data-lamp-bloom
                className={`lamp-bloom h-full w-full rounded-full ${reducedMotion ? "" : "opacity-0"}`}
              />
            </div>
            {/* The lamp button: a ring over the lamp, with a hand-lettered hint.
                Before the light it breathes; after, it fades and is out of reach. */}
            {!reducedMotion && (
              <div
                ref={lampWrapRef}
                data-lamp-wrap
                inert={lit}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={lampSpot}
              >
                <button
                  type="button"
                  aria-label={lampLabel}
                  onClick={handlePress}
                  className="relative block h-lamp-target w-lamp-target cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  <span
                    ref={ringRef}
                    aria-hidden="true"
                    data-lamp-ring
                    className="absolute inset-0 rounded-full border-2 border-paper"
                  />
                </button>
                <p
                  aria-hidden="true"
                  className="tilt-left-sm pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap font-handwriting text-hand text-paper text-shadow-image"
                >
                  {lampHint}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="vignette pointer-events-none absolute inset-0" />
      </div>

      {/* The letter, in the middle of the scene: after the camera has pushed
          in, that is where the lamp is. `inert` until it starts to appear:
          nothing in it can be reached by Tab or a screen reader before. Until
          then it is cut to one screen (it is invisible anyway), so the dark
          scene is one screen tall; then it grows to its own height and the
          scene with it. It flows over the room (the room is sticky). */}
      <div
        data-letter-wrap
        inert={!openNow}
        className={`pointer-events-none relative z-10 col-start-1 row-start-1 flex items-center justify-center pb-24 pl-4 pr-12 pt-16 md:px-16 ${openNow ? "min-h-screen" : "h-screen overflow-hidden"}`}
      >
        <article
          ref={letterRef}
          data-letter
          className={`tilt-right-sm pointer-events-auto relative flex w-full flex-col gap-4 rounded-sm bg-paper p-6 text-ink shadow-paper md:w-letter-w ${reducedMotion ? "" : "opacity-0"}`}
        >
          <div
            aria-hidden="true"
            className="tilt-right-lg absolute -top-2 left-1/3 h-tape-h w-tape-w bg-tape"
          />
          {/* ink/80, not ink/60 like the other cards: on paper ink/60 is 4.1 to 1,
              below the 4.5 small text needs. */}
          <p className="font-typewriter text-caption tracking-label text-ink/80">
            {chapterLabel} {chapter.number} · {contactLabel}
          </p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-card-title text-ink focus:outline-none"
          >
            {storyContact.title}
          </h2>
          <p className="font-typewriter text-small text-ink">{storyContact.text}</p>
          <p className="font-display text-h3 italic text-ink">{contactQuote}</p>
          <ul className="flex flex-col gap-2 font-typewriter text-small">
            <li>
              <a
                href={`mailto:${site.email}`}
                className={`text-ink underline underline-offset-4 ${outline}`}
              >
                {site.email}
              </a>
            </li>
            <li>
              <a
                href={site.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`text-ink underline underline-offset-4 ${outline}`}
              >
                {githubLabel}
              </a>
            </li>
          </ul>
          <a
            ref={tagRef}
            data-resume-tag
            href="/resume.pdf"
            download
            className={`tilt-left relative top-0 flex h-resume-h w-resume-w items-center justify-center self-end rounded-sm bg-sticky-yellow font-typewriter text-small text-ink shadow-paper transition-lift hover:-top-1 hover:shadow-paper-lifted motion-reduce:hover:top-0 ${outline}`}
          >
            {resumeLabel}
          </a>
          <LetterForm />
        </article>
      </div>
    </div>
  );
}
