import Image from "next/image";

type Project = {
  title: string;
  text: string;
  image: { src: string; alt: string; width: number; height: number };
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
// Which part of each picture stays in the tall frame (object-cover cuts the
// sides of a wide picture). Portfolio: the left, with the headline and buttons.
// AI Hackathon: the middle, with the Hackathon screen and the laptop (the
// Owner's face is cut to a sliver: no position keeps both the screen and the
// face, `object-right` keeps the face but not the screen). Capstone: the left,
// with the app's logo, tabs and the start of the timeline.
const photoPositions = ["object-left", "object-center", "object-left"];

// The laptop screen in scene 1: a sheet of paper that holds one Polaroid per
// project. The size and place of the screen belong to the parent (SceneOne);
// this fills whatever box it is given. The text is real DOM text (not part of
// an image), so a screen reader reads it. Each Polaroid shows a screenshot or
// photo of the project in a tall frame.
export default function LaptopScreen({ projects }: LaptopScreenProps) {
  return (
    <div
      data-laptop-screen
      className="h-full w-full overflow-hidden rounded-sm bg-screen shadow-paper"
    >
      {/* Narrow screens: a simple stack, one row per project. From md up: three
          Polaroids side by side, like Figma. */}
      {/* The gap is 24 px: tilted cards (+3, -2, +1 degrees) swing their corners
          sideways by up to about 20 px, and a 16 px gap let two corners overlap by
          2 to 7 px. On a tall tablet (portrait) the screen is as wide as the window
          and the chapter tabs (up to 50 px out from the right edge) would cover the
          third card, so the side padding is 64 px there. */}
      <ul className="flex h-full flex-col justify-center gap-6 p-4 md:flex-row md:items-start md:justify-around md:gap-6 md:p-8 md:portrait:px-16">
        {projects.map((project, index) => (
          <li key={project.title} className="md:min-w-0 md:flex-1">
            <article
              className={`relative top-0 flex gap-2 bg-paper p-2 text-ink shadow-paper transition-lift hover:-top-1 hover:shadow-paper-lifted motion-reduce:hover:top-0 md:block ${tilts[index % tilts.length]}`}
            >
              <div
                aria-hidden="true"
                className={`absolute -top-2 left-4 h-tape-h w-tape-w md:left-1/3 ${tapes[index % tapes.length]}`}
              />
              {/* The photo frame keeps a tall shape and clips the picture. The
                  picture fills it (object-cover, never stretched). It loads
                  lazily: the stage is in view long before the screen shows. */}
              <div className="relative aspect-3/4 w-24 shrink-0 overflow-hidden border border-ink/15 bg-screen md:w-full">
                <Image
                  src={project.image.src}
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                  className={`h-full w-full object-cover ${photoPositions[index % photoPositions.length]}`}
                />
              </div>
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
