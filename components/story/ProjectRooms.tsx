"use client";

import { ArrowUp } from "lucide-react";
import { useState } from "react";
import ProjectRoom from "@/components/story/ProjectRoom";
import { backToDeskLabel, projectRoomsLabel, storyRooms } from "@/content/story";

type ProjectRoomsProps = {
  // False until the rooms start to appear: then nothing in here can be reached
  // by the mouse, a tap or the Tab key (inert).
  open: boolean;
  reducedMotion: boolean;
  // Scroll back to where the camera zoomed into the laptop.
  onBack: () => void;
};

// The three project rooms of the black and white world, in a row (a swipe row
// on a narrow screen, three columns from md up), and the "back to the desk"
// button. It fills the box its parent gives it. The button and each room's
// wrapper carry data-bw-reveal: SceneOne finds those and makes them appear one
// after another (the button first), so nothing of this shows before its time.
// State: `activeIndex` is which room has its colour back after a tap (only one
// at a time). Hover and keyboard focus colour a room by CSS, not by this state.
export default function ProjectRooms({ open, reducedMotion, onBack }: ProjectRoomsProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <div
      data-bw-rooms
      inert={open ? undefined : true}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
    >
      <button
        type="button"
        data-bw-reveal
        onClick={onBack}
        className="pointer-events-auto absolute left-4 top-4 flex h-12 min-w-12 items-center gap-2 rounded-sm bg-paper px-4 font-handwriting text-hand text-ink shadow-paper hover:shadow-paper-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ArrowUp aria-hidden="true" className="size-4" />
        {backToDeskLabel}
      </button>
      <div
        role="group"
        aria-label={projectRoomsLabel}
        className="pointer-events-auto flex w-full snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 py-8 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-8"
      >
        {storyRooms.map((room, index) => (
          <div key={room.title} data-room-item data-bw-reveal className="w-room-w shrink-0 snap-center md:w-auto">
            <ProjectRoom
              title={room.title}
              text={room.text}
              image={room.image}
              href={room.href}
              active={activeIndex === index}
              onActiveChange={(next) => setActiveIndex(next ? index : null)}
              reducedMotion={reducedMotion}
              index={index}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
