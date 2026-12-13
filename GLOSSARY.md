# Portfolio

A personal portfolio for a developer (Full-stack, student), read by Recruiters and Clients, who can contact the Owner through it. Since v2 the home page is a scroll story told in one room. A plain page with the same content sits next to it.

## Language

### People

**Owner**:
The person this portfolio presents.
_Avoid_: Author, user, me

**Visitor**:
Anyone who views the site. A Visitor is either a Recruiter or a Client.
_Avoid_: User, audience, reader

**Recruiter**:
A Visitor evaluating the Owner for employment.
_Avoid_: HR, company, employer

**Client**:
A Visitor considering hiring the Owner for freelance work.
_Avoid_: Customer, freelance client

### Story (v2)

**Story**:
The home page `/`. A Visitor scrolls through seven Scenes in one room. It is the main way to read the portfolio.
_Avoid_: Slideshow, intro, landing animation

**Scene**:
One part of the Story, numbered 0 to 6, with its own picture of the room and its own motion. Scene 0 is the door, Scene 6 is the contact letter.
_Avoid_: Slide, screen, level

**Chapter**:
The name of a Scene as shown on the chapter tabs and the chapter card, for example "How I work". Each Scene has exactly one Chapter.
_Avoid_: Section, page, tab (the tab only shows the Chapter)

**Details page**:
The route `/details`. The same content as the Story, as a still page with no motion. It is the fallback for reduced motion, no JavaScript and screen readers. It used to be called `/skip` and that address still redirects.
_Avoid_: Skip page, skip the tour page, plain version

**Dialog**:
A native `<dialog>` a Visitor opens from a Scene to read more: a project room, the book, the photo gallery, the certificate, the note, or the game story.
_Avoid_: Modal, popup, lightbox

**Story layer**:
Everything under `components/story/` and `app/(story)/`. It may use the extra fonts, shadows and the gradients listed in `docs/v2/DESIGN-v2.md`. Nothing outside it may.
_Avoid_: v2 code, scene code

**Reduced motion**:
The Visitor's system setting that asks for less movement. The Story then shows still pictures, never locks the scroll, and keeps all text.
_Avoid_: Accessibility mode, no-animation mode

### House (v3, planned)

These terms are for v3. They become true when v3.0.0 is released. Until then the Story terms above describe the live site.

**House**:
The 3D world of v3: a city street, a house with two floors, and a garden. A Visitor scrolls to walk through it. It replaces the Story as the home page `/` at v3.0.0.
_Avoid_: 3D room, game, level, map

**House chapter**:
One numbered part (0 to 10) of the House tour, such as the Kitchen or the Secret study. Not the same as a Story Chapter, which names a Scene of v2.
_Avoid_: Scene, level, section

**Stop**:
A place on the camera path where the camera pauses and the labels of that spot appear.
_Avoid_: Waypoint, checkpoint, keyframe

**Hotspot**:
An object in the House that has a label and a Look closer card.
_Avoid_: Clickable, interactive object, pin

**Look closer card**:
The `<dialog>` a Visitor opens from a Hotspot to read more. It is real HTML, so a screen reader can read it.
_Avoid_: Modal, popup, tooltip

**HUD**:
The flat controls drawn over the 3D picture: the House map, subtitles, sound button, progress line and the skip link.
_Avoid_: Overlay, UI, toolbar

**House map**:
The small floor plan in the HUD. It shows the Visitor's position and the rooms already passed, and lets the Visitor jump back to a passed room.
_Avoid_: Minimap, menu, chapter tabs

**TV**:
The television in the living room. It plays v2 (the Story at `/story`) inside the House, as the father's old website.
_Avoid_: Screen, video, embed

**Secret study**:
The room upstairs that is the v2 room rebuilt in 3D, with deeper detail for each Project.
_Avoid_: Secret room, office, workroom

**Quality tier**:
One of `high`, `low` or `none`, chosen from the Visitor's device and settings. It sets texture size, effects and whether the TV embeds v2.
_Avoid_: Quality level, graphics setting, mode

**Fallback**:
What a Visitor gets when the House cannot run (no WebGL, a very weak device, or reduced motion): the Details page, with a link to the Story.
_Avoid_: Plan B, lite mode, mobile version

**House layer**:
Everything under `app/house/`, `components/house/`, `lib/house/` and `content/house.ts`. It may use the exceptions in `docs/v3/DESIGN-v3.md`. Nothing outside it may.
_Avoid_: v3 code, 3D code

### Page (v1 and the Details page)

**Hero**:
The top of the old v1 page that introduces the Owner by name. The Hero is not a Section. Not rendered since v2 (the name sits on the chapter card of Scene 1 and on the Details page).
_Avoid_: Header, banner, intro section

**Section**:
One of the titled, navbar-linked parts of the page: About, Projects or Contact. The Hero and the Footer are not Sections.
_Avoid_: Block, page, panel

**Footer**:
The bottom strip of the page with the copyright line. The Footer is not a Section.
_Avoid_: Bottom bar

**Contact form**:
The form where a Visitor writes a Message to the Owner. It is the letter in Scene 6 and a section of the Details page. Sending requires the Visitor's consent to the Privacy page. The `mailto` email link stays next to it as the fallback.
_Avoid_: Contact page, enquiry form, message box

**Privacy page**:
The separate page that tells a Visitor what the Contact form collects, why, who processes it, how long it is kept, and how to ask for it to be deleted. It is not a Section.
_Avoid_: Privacy policy section, terms, PDPA page

**Styleguide**:
The unlinked, non-indexed page that shows every Token and Base component for visual checking.
_Avoid_: Design page, demo page, storybook

### Content

**Project**:
A real piece of work shown as a card in the Projects Section. Every Project links to at least one demo or code location. Projects are never invented to fill space.
_Avoid_: Work, item, case study, portfolio piece

**Project type**:
The single kind of work a Project is: Code/Web, AI/Agent or Design.
_Avoid_: Category, kind, tag

**Project status**:
Whether a Project is In progress or Finished. Finished is the default and is not shown.
_Avoid_: State, stage

**Stack**:
The tools and technologies one Project was built with.
_Avoid_: Tech, skills, tags

**Skill**:
Something the Owner can do or use, listed in the About Section. Skills are kept separately from any Project's Stack.
_Avoid_: Tech, tools, expertise

**Resume**:
The Owner's summary document that a Visitor can download.
_Avoid_: CV

**Message**:
What a Visitor sends through the Contact form: their name, their email, the text, and their consent. A Message is kept for 12 months, or less if the Visitor asks for it to be deleted. A submission caught as spam or over the sending limit is not a Message.
_Avoid_: Enquiry, lead, submission, contact

**Title flip**:
The moment the Owner's displayed role changes from Frontend Developer to Full-stack Developer everywhere on the site at once. It happens only after the Contact form has delivered a real Message in production.
_Avoid_: Rebrand, role change

**Placeholder**:
A `[[TODO: ...]]` marker for real content the Owner has not supplied yet. A Placeholder must never reach the live site.
_Avoid_: Dummy text, lorem ipsum, sample data

### Design system

**Token**:
A named design value (color, type size, spacing, radius, shadow, container width) defined in DESIGN.md. Only Tokens may be used for these values.
_Avoid_: Variable, theme value, style constant

**Base component**:
A small reusable building block (Button, Card, Tag, Navbar, Section, Container) made only from Tokens. The Hero, the Sections and the Footer are composed from Base components.
_Avoid_: Primitive, atom, UI kit

**Large screen**:
Viewport width of 768px or more. Anything narrower is **Mobile**.
_Avoid_: Desktop, tablet
