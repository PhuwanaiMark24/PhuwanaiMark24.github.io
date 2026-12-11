// Round-1 content of the v2 "Room story" (docs/v2/v2-content-draft.md).
// Used by the Skip the tour page now and by the story scenes later, so the
// words live in one place. Do not add text here that the Owner has not
// confirmed; use a `[[TODO: ...]]` Placeholder instead. Never state a rank
// for the Hackathon: the organizer did not publish one.
import { codeUrls } from "@/content/projects";

// Navbar links of the Skip the tour page. Hrefs match the Section ids there.
// "/details#..." (not "#...") so the same links work from /privacy too.
export const skipNavLinks = [
  { label: "Projects", href: "/details#built" },
  { label: "Timeline", href: "/details#been" },
  { label: "Contact", href: "/details#contact" },
];

// Scene 0: the loader (content draft §1: the loader shows quote 1 only). The
// straight quotation marks come from the Figma mockup (frame S0A).
export const loaderQuote =
  "\"Great code won't save you if you can't work with AI.\"";
export const openDoorLabel = "Open the door";
// Scene 1: the small label above the chapter name ("CHAPTER 01"; the number
// comes from components/story/chapters.ts), the hand-lettered hint and the alt
// text of the desk photo (no names).
export const chapterLabel = "CHAPTER";
export const comeCloserHint = "come closer";
export const deskImageAlt =
  "A sunlit desk in front of a big window, with an open laptop, a pink alarm clock, a cactus, headphones and a desk lamp.";
// Subtitle for the door sound (Figma S0B). Round 1 has no sound file yet.
// Alt text for the door photo.
export const doorImageAlt =
  "A closed wooden door with four raised panels and a brass doorknob.";
export const doorCaption = "[ a door creaks open ]";
export const loaderImageAlt =
  "A bright home office a white desk under a bay window with a laptop, a desk lamp and a pink notebook, a dark bookshelf on the left and a cork board on the right.";

// Scene 1: the three project Polaroids (content draft §2). `image` is the
// screenshot or photo in public/story/projects/ (`width` and `height` are the
// file's real size in px). `alt` says what the picture shows, written from the
// picture itself: no names of people.
export const storyProjects = [
  {
    title: "Portfolio",
    timelineTitle: "Website (this portfolio)",
    text: "Built from zero a simple v1, a scroll-story v2, and a 3D v3 next.",
    image: {
      src: "/story/projects/portfolio.webp",
      alt: "Screenshot of the portfolio home page a dark page with a navigation bar (About, Projects, Contact), a large headline, a one-line tagline, Download resume and View projects buttons, and the start of an About section.",
      width: 1482,
      height: 890,
    },
  },
  {
    title: "AI Hackathon",
    timelineTitle: "AI Hackathon",
    text: "Truck-dispatch solver. 30 finalists out of 264 teams. Honorable Mention.",
    image: {
      src: "/story/projects/ai-route-optimization-2026.webp",
      alt: "Photo from the AI Hackathon a large dark hall with a screen showing the Hackathon logo, people at tables with their faces blurred, an open laptop with code in the foreground, and a young man in a white shirt looking toward the camera.",
      width: 1477,
      height: 1108,
    },
  },
  {
    title: "CEDT Capstone",
    timelineTitle: "CEDT Solution Capstone",
    text: "A live platform used by students, professors and TAs.",
    image: {
      src: "/story/projects/capstone.webp",
      alt: "Screenshot of the CEDT Capstone web app a project page with Overview, Milestones and Bi-Weekly Grading tabs, a timeline view, and milestone cards with due dates, status tags and View Details buttons.",
      width: 1747,
      height: 907,
    },
  },
];

// Scene 1, part two: the black and white world (tickets 24 and 25). The
// subtitle types in while the room fades to gray (no sound file, so none is
// played). The three rooms are the same projects as the Polaroids. Each one opens
// a details dialog that ends with its GitHub link (`codeUrls` in content/projects.ts).
export const quietCaption = "[ the room goes quiet ]";
export const projectRoomsLabel = "Project rooms";
export const roomTapHint = "Tap again to open";
export const backToDeskLabel = "back to the desk";
// Scene 5: "Where I've been" (content draft §4). `line` is the one line on the
// card, `long` opens when a Visitor asks for more.
export const timeline = [
  {
    date: "17 Oct 2026",
    title: "AI Hackathon",
    line: "Honorable Mention, 30 finalists from 264 teams. My dispatch solver hit the target 4 of 4 days (baseline 0).",
    long: "At the AI Hackathon Route Optimization 2026, hosted by Bangkok University, 264 teams competed and 30 reached the final. We earned an Honorable Mention. My part was to collect the data, study routing algorithms and choose how to adapt them, then brief AI to write the code. I read that code to check it was correct. The solver hit the service target on 4 of 4 days (baseline 0), raised contribution by 26.4%, and wasted no concrete.",
  },
  {
    date: "Oct 2026 – present",
    title: "CEDT Solution Capstone",
    line: "UX/UI and frontend on a live platform, working with backend, DevOps and PM.",
    long: "CEDT Solution is the student developer club that works like the department's software house. Students design, solve problems and build real products that the department uses, and the platform keeps growing. On the Capstone platform I work as the UX/UI designer and frontend developer, together with backend, DevOps and a project manager. Every two weeks we report progress to the TAs and professors.",
  },
  {
    date: "Nov 2026 – present",
    title: "Website (this portfolio)",
    line: "Built from zero. Simple v1, scroll-story v2, and a 3D v3 on the way.",
    long: "I built this site from zero to show real progress. Version 1 was simple, with a few small features. Version 2 turns the page into a story you scroll through, scene by scene. Version 3 is planned 3D, with a full backend connected so visitors can interact.",
  },
];

// The long text of a room is the timeline entry's `long` (the same copy as the
// /details page and the scene 5 dialog), found by `timelineTitle`. A room that has
// no such entry would fall back to its one line. `codeUrl` comes from
// content/projects.ts.
export const viewCodeLabel = "View code on GitHub";
// Screen reader name of that link: it says which room, and that it opens a new tab.
export function viewCodeAriaLabel(title: string) {
  return `${viewCodeLabel} for ${title}, opens in a new tab`;
}
export const storyRooms = storyProjects.map((project) => ({
  ...project,
  long: timeline.find((entry) => entry.title === project.timelineTitle)?.long ?? project.text,
  codeUrl: codeUrls[project.title],
}));
// What a screen reader says for a room: the name, and what a press does.
export function roomLabel(room: { title: string }, action: "link" | "details" | false = false) {
  if (action === "link") return `${room.title}, open the live site`;
  if (action === "details") return `${room.title}, open details`;
  return room.title;
}

// Scene 5: the quote on the chapter card (content draft §1), the three times of
// day on the badge, the three photos of the sky and their alt texts, and the
// label of the dialog's button. The same room is shown three times, so only the
// first photo has an alt: a screen reader hears the room once. With reduced
// motion only the night photo is shown, with its own alt.
export const whereIveBeenQuote =
  "Everything moves so fast, you forget who you are.";
export const timePhases = ["sunset", "dusk", "night"] as const;
export const skyImages = [
  {
    src: "/story/rooms/room-2-sunset.webp",
    alt: "The home office again, with the sky in the bay window going from sunset to dusk to night.",
  },
  { src: "/story/rooms/room-3-dusk.webp", alt: "" },
  { src: "/story/rooms/room-4-night.webp", alt: "" },
];
export const skyNightAlt =
  "The home office at night, with city lights in the distance through the bay window.";
export const closeLabel = "Close";

// Scene 6: Contact (content draft §5, confirmed by the Owner).
export const storyContact = {
  title: "Let's talk.",
  text: "I'm looking for a frontend or full-stack internship. Send me a note. I'd love to hear from you.",
};

// Scene 6: the epigraph on the letter (content draft §1), the small label above
// the heading ("CHAPTER 06 · CONTACT"; the number comes from chapters.ts), the
// lamp button's name (it says what happens), the hand-lettered hint beside it
// and the alt text of the lit room (no names). The links come from content/site.ts.
export const contactQuote = "Don't copy anyone. It always starts with you.";
export const contactLabel = "CONTACT";
export const lampLabel = "Turn on the lamp to read the contact letter";
export const lampHint = "click the lamp";
export const lampImageAlt =
  "The home office at night with the desk lamp switched on a warm light falls on the desk, the laptop and the headphones.";
export const resumeLabel = "resume.pdf ↓";

// Scene 6: the form in the letter (content draft §5, confirmed by the Owner).
// The labels are hand-lettered above the ink lines. The consent text is
// "I accept the privacy policy"; the link is on the last two words. The arrow
// on the stamp is an icon, not text. What comes back after a send (success,
// failure, too many) is in content/contact.ts, shared with the /details form.
export const letterForm = {
  nameLabel: "your name",
  emailLabel: "your email",
  messageLabel: "say something…",
  consentBefore: "I accept the ",
  consentLink: "privacy policy",
  send: "Send",
  sending: "Sending…",
};

// Scene 4: "How I work" (content draft §1 and §3, confirmed by the Owner). The
// epigraph is on the chapter card, the certificate is DOM text on the blank
// mat of the framed picture in the photo, and the story card is pinned below.
// The Post-it columns are only labels. Not used from Figma: "first competition"
// and the blurred signatures (not confirmed by the Owner).
export const howIWorkQuote =
  "Good ideas are everywhere. Few survive unless you dare to be different.";
export const boardImageAlt =
  "A white wall with a cork board in three columns covered in coloured sticky notes, a large empty picture frame, and a small wooden shelf with a plant.";
export const boardColumns = ["To do", "Doing", "Done"];
export const certificate = {
  title: "CERTIFICATE",
  event: "AI HACKATHON ROUTE OPTIMIZATION 2026",
  where: "Bangkok University · 17 Oct 2026",
  stamp: ["Honorable", "Mention"],
};
// The photo of the real certificate (public/story/certificate.webp, 1490x832).
// The other people's signatures are blurred in the file: never replace it with
// the original. The alt text says what the certificate says.
export const certificateImage = {
  src: "/story/certificate.webp",
  width: 1490,
  height: 832,
  alt: "Certificate of honorable mention, AI Hackathon Route Optimization 2026, Bangkok University, 17 October 2026; signatures blurred",
  buttonLabel: "View original certificate",
  dialogLabel: "The original certificate",
};
export const howIWorkCard = {
  label: "HOW I WORK",
  text: "I gather the data, study the algorithm, and choose the approach. Then I brief AI to write the code, and I read it to make sure it works.",
};

// Scene 4: the yellow Post-it that lands in Done can be pressed to read the
// Owner's own note (exact words). The details page does not show it.
export const stickyNote = {
  buttonLabel: "Read the note",
  dialogLabel: "A note from me",
  // The Owner's signature under the note (public/story/signature-ink.webp, a
  // transparent picture; `width` and `height` are the file's real size in px).
  signature: {
    src: "/story/signature-ink.webp",
    width: 1200,
    height: 560,
    alt: "Signature of Phuwanai",
  },
  text: "I was really determined to make this work, and I hope everyone likes it. I put all the faith I have into it, and I hope you enjoy it too. I live by the saying that Rome wasn't built in a day.",
};

// Scene 2: "I believe". The four sentences are the Owner's own handwriting, as
// transparent images in public/story/handwriting/ (`width` and `height` are the
// file's real size in px). `text` is exactly what the image says: it is what a
// screen reader and the Skip page get. The chapter card shows only the label and the name.
// Sentences 1 to 3 are written on two lines in the picture (the second line
// starts further right). `split` is the % of the picture's height where the
// first line ends (measured in the pixels: no ink crosses it to the right of
// where the second line starts). `lineEnds` are the % of the picture's width
// where the ink of each line ends. The scene writes the first line, then the
// second. Sentence 4 is one line: `split` is null.
export const beliefs = [
  {
    src: "/story/handwriting/hand-lg-1.webp",
    width: 1894,
    height: 303,
    text: "Anyone can build a website now. Thinking it through is different.",
    split: 45 as number | null,
    lineEnds: [69.6, 99.5],
  },
  {
    src: "/story/handwriting/hand-lg-2.webp",
    width: 1966,
    height: 291,
    text: "The knowledge is free for everyone. Doing the work is what sets you apart.",
    split: 41 as number | null,
    lineEnds: [96.2, 99.5],
  },
  {
    src: "/story/handwriting/hand-lg-3.webp",
    width: 1736,
    height: 248,
    text: "A website is your face. \"Wow\" is not enough. People should see how it works.",
    split: 44 as number | null,
    lineEnds: [83.4, 99.5],
  },
  {
    src: "/story/handwriting/hand-lg-4.webp",
    width: 1539,
    height: 191,
    text: "Keep moving forward, and charge in.",
    split: null as number | null,
    lineEnds: [99.4],
  },
];
export const notebookImageAlt =
  "An open notebook with empty cream pages and a black pen on a white desk, with a pink alarm clock, a window and a pen holder around it.";

// Scene 3: "What I'm into". The epigraph (content draft §1), the two cards the
// Owner supplied, and the alt text of the shelf photo. The READING card shows
// only the title: no hand label and no arrow, and no author is given.
// No game character, logo or brand anywhere: the controller is "white".
export const shelfQuote = "The only hope in code never stop thinking new.";
export const shelfImageAlt =
  "A dark bookshelf full of books and empty picture frames, a cactus in a pot, a stack of books, and a white game controller on the lower right shelf.";
export const intoCards = [
  {
    label: "PLAYING",
    text: "I like action RPGs where I catch monsters, fight, farm for hours, and build something new.",
  },
  {
    label: "READING",
    text: "The Mountain Is You",
  },
];

// Scene 3, the game story (tickets 21 and 27): eleven stained glass pictures
// that come after the PLAYING card, then a closing quote. The pictures are
// decoration (alt is empty); `markup` is the line written with the marks below; `caption` (no marks) is
// the line shown on the picture and the main text on the Skip page, and
// `segments` is what the dialog draws (the Owner will edit these); `desc` describes the
// picture, for a screen reader. `width` and `height` are the file's real size.
// No name, no character and no logo from any game, anywhere.
const stainedSize = { width: 2048, height: 1143 };

// A caption is written with simple marks: *word* is strong (larger), _word_ is
// light (smaller and fainter), the rest is normal. One function cuts it into
// segments for the screen; `plainCaption` gives the words alone (for a screen
// reader and the details page). A mark left over (an odd number of * or _) is a
// typo in this file, so it throws when the page is built instead of showing on screen.
export type CaptionStyle = "normal" | "strong" | "light";
export type CaptionSegment = { text: string; style: CaptionStyle };
export function parseCaption(markup: string): CaptionSegment[] {
  const segments: CaptionSegment[] = [];
  let from = 0;
  for (const match of markup.matchAll(/\*([^*_]+)\*|_([^*_]+)_/g)) {
    if (match.index > from) segments.push({ text: markup.slice(from, match.index), style: "normal" });
    segments.push(
      match[1] !== undefined ? { text: match[1], style: "strong" } : { text: match[2], style: "light" },
    );
    from = match.index + match[0].length;
  }
  if (from < markup.length) segments.push({ text: markup.slice(from), style: "normal" });
  if (segments.some((segment) => /[*_]/.test(segment.text))) {
    throw new Error(`Caption has a mark left over: ${markup}`);
  }
  return segments;
}
export const plainCaption = (markup: string) =>
  parseCaption(markup)
    .map((segment) => segment.text)
    .join("");
export const stainedFrames = [
  { src: "/story/stained/stained-1.webp", markup: "At *dawn*, I stood at the foot of a *mountain* that looked _far too tall_.", desc: "At dawn a traveller in a purple cloak stands at the foot of a mountain, and a blue dragon sits on the peak." },
  { src: "/story/stained/stained-2.webp", markup: "At *noon*, up on the rock, I met a *dragon*, and we chose to go on *together*.", desc: "At noon the traveller climbs the mountain and finds the dragon on the top." },
  { src: "/story/stained/stained-3.webp", markup: "By *sunset*, we were flying low over the sea, _side by side_.", desc: "At sunset the traveller rides the dragon low over the sea." },
  { src: "/story/stained/stained-4.webp", markup: "*Night* came and the sea went dark. _We kept flying under the stars._", desc: "At night the dragon and the traveller fly over a dark sea under the stars and a thin moon." },
  { src: "/story/stained/stained-5.webp", markup: "A *new morning*, bright and hot. _A far city lay below us_, and it felt like *hope*.", desc: "On a bright new morning they fly high above a far away city." },
  { src: "/story/stained/stained-6.webp", markup: "We landed in a *river*, drank together, and rested in the _cool shade of the forest_.", desc: "They land in a river, drink together, and rest in the shade of the forest." },
  { src: "/story/stained/stained-7.webp", markup: "At sunset the *desert* burned, and a *sandstorm* was always ready to strike. _We kept going._", desc: "Near sunset they cross a burning desert while a sandstorm builds." },
  { src: "/story/stained/stained-8.webp", markup: "*Night* again, a snowstorm, and creatures hiding in the dark. _We stayed close_ and fought through.", desc: "In a night blizzard they push past dark shadow monsters." },
  { src: "/story/stained/stained-9.webp", markup: "Then a mountain so high that the *snow* never stopped. _The cold was brutal_, and still we did *not* stop.", desc: "Before sunrise they climb a very high snow mountain through thick snow." },
  { src: "/story/stained/stained-10.webp", markup: "At the very *top*, above the clouds, we finally rested and watched the *aurora*.", desc: "On a summit above a sea of clouds, under the northern lights, the traveller leans on the dragon to rest." },
  { src: "/story/stained/stained-11.webp", markup: "*Shooting stars* crossed the sky, and a great *comet* with them. We made a wish, *together*.", desc: "Shooting stars and a huge comet cross the sky. The traveller and the dragon stand side by side, looking the same way, and the traveller prays with joined hands." },
].map(({ markup, ...frame }) => ({
  ...frame,
  ...stainedSize,
  caption: plainCaption(markup),
  segments: parseCaption(markup),
}));
// The closing quote, two lines, as the Owner confirmed (the Thai original is
// "เรื่องราวที่ดูเหมือนจะจบลง และสมหวัง แต่สำหรับผมและคู่หู มันกำลังเริ่มต้นต่างหาก").
export const stainedQuote = [
  "The story seems to have ended, and every wish has come true.",
  "But for me and my partner, it is only just beginning.",
];
export const stainedLabels = {
  // The heading of the words-only version (screen reader and Skip page).
  story: "The game story",
  // The ring on the controller, its hint, and the buttons of the dialog it opens.
  open: "Open the game story",
  hint: "Tap the controller",
  close: "Close the game story",
  back: "Back to the shelf",
  next: "Next scene",
  show: (index: number, total: number) => `Show picture ${index + 1} of ${total}`,
  // Read out when the picture changes.
  scene: (index: number, total: number) => `Scene ${index + 1} of ${total}`,
};

// Scene 3: the three picture frames on the top row of the shelf photo, each a
// small photo gallery. `spot` is where the frame is in room-shelf.webp, as % of
// the photo (so a button put there follows the frame on every screen). `width`
// and `height` of a photo are the file's real size in px. `caption` is optional.
// No names of other people and no numbers beyond what the Owner wrote.
// The middle frame of the shelf holds the CEDT logo (a white square). `spot` is the
// white paper area inside the frame, as % of the photo (2560x1429). Not a button.
export const shelfLogo = {
  src: "/story/frames/frame-cedt.webp",
  width: 554,
  height: 554,
  alt: "CEDT, Computer Engineering and Digital Technology",
  label: "CEDT",
  // What the details page says about this frame.
  description:
    "I am Phuwanai Aphichitpongchai, studying CEDT, Computer Engineering, at Chulalongkorn University.",
  spot: { left: 37.81, top: 43.39, width: 9.92, height: 18.54 },
};
export const shelfFramesHint = "Tap a frame";
export const shelfFrames = [
  {
    id: "school",
    title: "Chonradsadornumrung School, Chonburi",
    intro: "Where I finished school.",
    spot: { left: 10.47, top: 11.9, width: 9.06, height: 19.25 },
    photos: [
      {
        src: "/story/frames/frame-school-1.webp",
        width: 1108,
        height: 1477,
        alt: "Graduation day in school uniform with a Gifted Gen XVII sash",
        caption: "Graduation day" as string | undefined,
      },
      {
        src: "/story/frames/frame-school-2.webp",
        width: 1477,
        height: 1108,
        alt: "Friends lying together in a ball pit",
        caption: "Fun with friends" as string | undefined,
      },
      {
        src: "/story/frames/frame-school-3.webp",
        width: 1108,
        height: 1477,
        alt: "A young man in a brown blazer standing on a sandy beach under palm trees, with the sun low over the sea",
        caption: "The last photo of graduation day, inside the CRU grounds" as string | undefined,
      },
    ],
  },
  {
    id: "chula",
    title: "Chulalongkorn University, Bangkok",
    intro: "Stepping through the gates of Chamchuri.",
    spot: { left: 43.44, top: 11.9, width: 9.69, height: 19.25 },
    photos: [
      {
        src: "/story/frames/frame-chula-1.webp",
        width: 600,
        height: 800,
        alt: "Portrait in Chulalongkorn uniform",
        caption: "Next step, Phuwanai Aphichitpongchai" as string | undefined,
      },
      {
        src: "/story/frames/frame-chula-2.webp",
        width: 1477,
        height: 1108,
        alt: "Auditorium during Hello Computer Engineering World 2026",
        caption: "Hello Computer Engineering World 2026" as string | undefined,
      },
      {
        src: "/story/frames/frame-chula-3.webp",
        width: 1108,
        height: 1477,
        alt: "A lecture room seen from the back, with students at desks, water bottles in front and a food business presentation on the screen",
        caption: "Friday Activity, a tour of the CPF factory, which makes ready-to-eat processed food" as string | undefined,
      },
    ],
  },
  {
    id: "build",
    title: "Building projects",
    intro: "Where ideas turn into working things.",
    spot: { left: 73.63, top: 11.55, width: 11.91, height: 19.03 },
    photos: [
      {
        src: "/story/frames/frame-build-1.webp",
        width: 1108,
        height: 1477,
        alt: "Selfie at the AI Hackathon Route Optimization 2026",
        caption: "AI Hackathon, Route Optimization 2026" as string | undefined,
      },
      {
        src: "/story/frames/frame-build-2.webp",
        width: 1108,
        height: 1477,
        alt: "Hand holding a breadboard full of jumper wires",
        caption: "Wiring a circuit" as string | undefined,
      },
      {
        src: "/story/frames/frame-build-3.webp",
        width: 1477,
        height: 1108,
        alt: "Five students in school uniform standing in front of the AI Hackathon banner, two of them holding a trophy and a framed sign",
        caption: "Getting to know juniors from my old school, and congratulations to them on their award" as string | undefined,
      },
    ],
  },
];
// The name of a frame's button (and its dialog): it says what happens.
export function frameButtonLabel(frame: { title: string }) {
  return `Open photos ${frame.title}`;
}
export const galleryLabels = {
  previous: "Previous photo",
  next: "Next photo",
  // "Photo 2 of 3", read out by a screen reader when the photo changes.
  position: (index: number, total: number) => `Photo ${index + 1} of ${total}`,
  showPhoto: (index: number, total: number) => `Show photo ${index + 1} of ${total}`,
};

// Scene 3: the book behind the READING card. Only what the Owner supplied: the
// cover, the title, the author, the subtitle and the two-paragraph description.
// No review, no quote.
export const book = {
  src: "/story/book-mountain-is-you.webp",
  width: 667,
  height: 1000,
  alt: "Book cover The Mountain Is You by Brianna Wiest",
  status: "Currently reading",
  title: "The Mountain Is You",
  author: "Brianna Wiest",
  subtitle: "Transforming Self-Sabotage into Self-Mastery",
  // Two paragraphs, shown under the subtitle (the book dialog and the details page).
  description: [
    "Imagine carrying a heavy backpack up a mountain and complaining that the path is far too steep. Then you open the bag and find only stones, stones you picked up and put in yourself, one by one, over many years. The job of this book is to show you those stones, so you can decide to put them down by yourself.",
    "It is a book about self-sabotage, the habits and beliefs that quietly hold us back, and about turning them into self-mastery. It is the book I am reading right now.",
  ],
  buttonLabel: "About this book",
  dialogLabel: "The book I am reading",
};

// One entry of `shelfFrames` (the dialog takes it as a prop).
export type ShelfFrame = (typeof shelfFrames)[number];

// The link at the top of the details page. It is a plain link (a full page
// load), so the story always starts again from its very first screen.
export const backToStory = {
  label: "Back to the story",
  ariaLabel: "Back to the story, from the very first screen",
};

// Read out by a screen reader while the page fades to black and moves to the details page.
export const leaveMessage = "Going to the details page";

// The idle nudge: shown after two minutes without any action on the story page.
export const scrollNudgeText = "Keep scrolling to follow the story";
