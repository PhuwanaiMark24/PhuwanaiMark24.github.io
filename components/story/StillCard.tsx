type StillCardProps = {
  title: string;
  quote: string;
  note: string;
};

// A paper card for a chapter that is not built yet: its name, its quote and a
// short note. All three texts come from content/story.ts through the shell.
export default function StillCard({ title, quote, note }: StillCardProps) {
  return (
    // mx-4: on a phone the card is as wide as the screen, and the tilt made its
    // corners stick out ~4px (the page could scroll sideways).
    <div className="tilt-left mx-4 max-w-prose rounded-sm bg-paper p-6 text-ink shadow-paper">
      <h2 className="font-display text-h1">{title}</h2>
      <p className="mt-4 font-display text-h2 italic">{quote}</p>
      <p className="mt-6 font-typewriter text-small">{note}</p>
    </div>
  );
}
