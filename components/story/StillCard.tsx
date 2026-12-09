type StillCardProps = {
  title: string;
  quote: string;
  note: string;
};

// A paper card for a chapter that is not built yet: its name, its quote and a
// short note. All three texts come from content/story.ts through the shell.
export default function StillCard({ title, quote, note }: StillCardProps) {
  return (
    <div className="tilt-left max-w-prose rounded-sm bg-paper p-6 text-ink shadow-paper">
      <h2 className="font-display text-h1">{title}</h2>
      <p className="mt-4 font-display text-h2 italic">{quote}</p>
      <p className="mt-6 font-typewriter text-small">{note}</p>
    </div>
  );
}
