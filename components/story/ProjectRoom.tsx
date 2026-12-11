"use client";

import Image from "next/image";
import { useId, type MouseEvent, type PointerEvent } from "react";
import { roomTilt, roomTiltFor } from "@/components/story/motion";
import { roomLabel, roomTapHint } from "@/content/story";

type ProjectRoomProps = {
  title: string;
  text: string;
  image: { src: string; width: number; height: number };
  // A web address. Without one the room is a <button>, not a link.
  href?: string;
  // Opens the room's details. Used by a room without a link.
  onOpen: () => void;
  // True after a tap: the room has its colour back.
  active: boolean;
  // Tells the parent that this room wants its colour (true) or lets it go.
  onActiveChange: (active: boolean) => void;
  reducedMotion: boolean;
  // Which resting tilt and tape colour this room has (from its place in the row).
  index: number;
};

const tilts = ["tilt-left-sm", "tilt-right-sm", "tilt-left"];
const tapes = ["bg-sticky-yellow", "bg-sticky-blue", "bg-sticky-pink"];
// Which part of each picture the wide frame keeps (like LaptopScreen).
const photoPositions = ["object-left-top", "object-center", "object-left-top"];

// One project "room" in the black and white world: a paper frame with a
// picture, the project's name and one line. The picture is gray until the
// Visitor points at it (hover), tabs to it (keyboard focus) or taps it. Those
// three are done by CSS classes (room-gray, room-color), so no code runs for
// them. Only the touch case needs code: on a phone the first tap gives the
// colour back and must NOT open the link; the second tap opens it.
// It is a link when `href` exists; without one it is a button that opens the
// room's details (a dialog the parent owns). The picture is
// decoration (alt is empty): the label names the project, and the one line is
// read as its description. The room does not move by GSAP itself (the box
// round it does), so its tilt toward the mouse is a plain CSS transform.
export default function ProjectRoom({
  title,
  text,
  image,
  href,
  onOpen,
  active,
  onActiveChange,
  reducedMotion,
  index,
}: ProjectRoomProps) {
  // useId gives this room its own id, so aria-describedby points at its own line.
  const lineId = useId();

  function handleClick(event: MouseEvent<HTMLElement>) {
    // With a mouse (hover exists) a press opens the room (the link, or the
    // details). On a touch screen the first tap only gives the colour back and
    // the second opens it.
    const canHover = window.matchMedia("(hover: hover)").matches;
    const firstTap = !canHover && !active;
    if (href) {
      if (firstTap) {
        event.preventDefault();
        onActiveChange(true);
      }
      return;
    }
    if (firstTap) onActiveChange(true);
    else onOpen();
  }

  // Tilt toward the mouse: only a real mouse, a window that can hover, and
  // motion allowed. Everything else leaves the card flat.
  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (reducedMotion || event.pointerType !== "mouse") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const { rotationX, rotationY } = roomTiltFor(
      (event.clientX - box.left) / box.width,
      (event.clientY - box.top) / box.height,
    );
    event.currentTarget.style.transform = `perspective(${roomTilt.perspective}px) rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;
  }
  function handlePointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.transform = "";
  }

  const className = `group relative block w-full bg-paper p-2 text-left text-ink shadow-paper transition-tilt hover:shadow-paper-lifted focus-visible:shadow-paper-lifted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent motion-reduce:transition-none ${tilts[index % tilts.length]}`;
  const photoClass = `h-full w-full object-cover transition-tint group-hover:room-color group-focus-visible:room-color motion-reduce:transition-none ${photoPositions[index % photoPositions.length]} ${active ? "room-color" : "room-gray"}`;

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`absolute -top-2 left-4 h-tape-h w-tape-w ${tapes[index % tapes.length]}`}
      />
      <span className="relative block aspect-video overflow-hidden border border-ink/15 bg-screen">
        <Image
          src={image.src}
          alt=""
          width={image.width}
          height={image.height}
          className={photoClass}
        />
      </span>
      <span className="block px-2 pb-2">
        <span className="mt-2 block font-handwriting text-hand-lg text-ink">{title}</span>
        <span id={lineId} className="block font-typewriter text-small text-ink">
          {text}
        </span>
        {active && (
          <span className="mt-1 block font-typewriter text-caption text-ink">{roomTapHint}</span>
        )}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={roomLabel({ title }, "link")}
        aria-describedby={lineId}
        data-room-card
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={className}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      type="button"
      aria-label={roomLabel({ title }, "details")}
      aria-describedby={lineId}
      data-room-card
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={className}
    >
      {content}
    </button>
  );
}
