import StoryShell from "@/components/story/StoryShell";
import { site } from "@/content/site";

// The home page: the Room story. Title and description come from the root
// layout (app/layout.tsx), so they stay the same as before.
export default function Home() {
  return (
    <main>
      {/* Plain text for search engines, screen readers and people without
          scripts. Hidden by sr-only, because Scene 0 shows the quote. */}
      <h1 className="sr-only">{site.name}</h1>
      <p className="sr-only">
        {site.role}. {site.tagline}
      </p>
      <noscript>
        <p>
          This site is a scroll story that needs JavaScript.{" "}
          <a href="/skip">Read the plain version</a>
        </p>
      </noscript>
      <StoryShell />
    </main>
  );
}
