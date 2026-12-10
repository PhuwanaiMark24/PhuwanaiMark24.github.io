type ChapterCardProps = {
  label: string;
  name: string;
  epigraph?: string;
  className?: string;
};

// The index card that names a chapter: a small label ("CHAPTER 04"), the name,
// and, if there is one, the epigraph, with a piece of tape on top. The scene that uses it says
// where it goes (`absolute` or `relative`, which also holds the tape) and how
// it tilts through `className`.
export default function ChapterCard({ label, name, epigraph, className = "" }: ChapterCardProps) {
  return (
    <div className={`rounded-sm bg-paper p-6 text-ink shadow-paper ${className}`}>
      <div
        aria-hidden="true"
        className="tilt-right-lg absolute -top-2 left-1/3 h-tape-h w-tape-w bg-tape"
      />
      {/* ink/80, not ink/60: on paper ink/60 is below the 4.5 to 1 small text needs. */}
      <p className="font-typewriter text-caption tracking-label text-ink/80">{label}</p>
      <h2 className="mt-1 font-display text-card-title text-ink">{name}</h2>
      {epigraph && <p className="mt-2 font-display text-h3 italic text-ink">{epigraph}</p>}
    </div>
  );
}
