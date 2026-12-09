type Project = {
  title: string;
  text: string;
};

type LaptopScreenProps = {
  projects: Project[];
};

// Hover: the Polaroid lifts a little (`top`, not a transform, so it does not
// fight GSAP's entrance; and `transition-lift` only covers `top` and the shadow,
// never opacity, transform or rotate, which GSAP owns) and its shadow gets darker. With reduced motion it
// only changes its shadow. No pointer cursor: it is not clickable in round 1.
// Each Polaroid has its own tilt (Figma S1B: +3, -2, +1 degrees) and its own
// colour of tape. Both repeat in turn if there are ever more than three.
const tilts = ["tilt-right-lg", "tilt-left", "tilt-right-sm"];
const tapes = ["bg-sticky-yellow", "bg-sticky-blue", "bg-sticky-pink"];

// The laptop screen in scene 1: a sheet of paper that holds one Polaroid per
// project. The size and place of the screen belong to the parent (SceneOne);
// this fills whatever box it is given. The text is real DOM text (not part of
// an image), so a screen reader reads it. Round 1 has no screenshots, so each
// Polaroid shows a blank paper frame.
export default function LaptopScreen({ projects }: LaptopScreenProps) {
  return (
    <div
      data-laptop-screen
      className="h-full w-full overflow-hidden rounded-sm bg-screen shadow-paper"
    >
      {/* Narrow screens: a simple stack, one row per project. From md up: three
          Polaroids side by side, like Figma. */}
      <ul className="flex h-full flex-col justify-center gap-6 p-4 md:flex-row md:items-start md:justify-around md:gap-4 md:p-8">
        {projects.map((project, index) => (
          <li key={project.title} className="md:min-w-0 md:flex-1">
            <article
              className={`relative top-0 flex gap-2 bg-paper p-2 text-ink shadow-paper transition-lift hover:-top-1 hover:shadow-paper-lifted motion-reduce:hover:top-0 md:block ${tilts[index % tilts.length]}`}
            >
              <div
                aria-hidden="true"
                className={`absolute -top-2 left-4 h-tape-h w-tape-w md:left-1/3 ${tapes[index % tapes.length]}`}
              />
              {/* The blank photo frame: no text, so it is hidden from readers. */}
              <div
                aria-hidden="true"
                className="aspect-3/4 w-24 shrink-0 border border-ink/15 bg-screen md:w-full"
              />
              <div className="min-w-0 px-2">
                <h3 className="font-handwriting text-hand-lg text-ink md:mt-2">
                  {project.title}
                </h3>
                <p className="font-typewriter text-small text-ink">{project.text}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
