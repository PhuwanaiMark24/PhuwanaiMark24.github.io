import { chapters } from "@/components/story/chapters";

// One full class name per colour: Tailwind only finds whole strings in code.
const tabColors = [
  "bg-sticky-yellow",
  "bg-sticky-blue",
  "bg-sticky-pink",
  "bg-sticky-green",
];

type ChapterNavProps = {
  // Index (0–6) of the chapter on screen. That tab sticks out further.
  current: number;
  // Called with the index of the tab the Visitor chose.
  onSelect: (index: number) => void;
};

// Post-it tabs 00–06 on the right edge. Each tab is a real <button>, so
// click, Tab, Enter and Space all work. `current` is the same number the
// shell keeps in state; this component only shows it.
export default function ChapterNav({ current, onSelect }: ChapterNavProps) {
  return (
    <nav
      aria-label="Chapters"
      className="fixed right-0 top-24 z-10 md:top-tab-top"
    >
      <ul className="flex flex-col gap-tab-gap">
        {chapters.map((chapter, index) => {
          const isCurrent = index === current;
          return (
            <li key={chapter.id}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-label={`${chapter.number} ${chapter.name}`}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative flex h-tab-h w-tab-w items-center rounded-md pl-2 font-typewriter text-small text-ink shadow-paper transition-all duration-fast ease-story-out hover:-right-tab-hidden-active focus-visible:-right-tab-hidden-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${tabColors[index % tabColors.length]} ${isCurrent ? "-right-tab-hidden-active" : "-right-tab-hidden"}`}
              >
                {chapter.number}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
