import StoryShell from "@/components/story/StoryShell";
import { site } from "@/content/site";

// The home page: the Room story. Title and description come from the root
// layout (app/layout.tsx), so they stay the same as before.
export default function Home() {
  return (
    <main>
      {/* Plain text for search engines and screen readers. The page's one <h1>
          (the Owner's name) is on the chapter card in Scene 1. */}
      <p className="sr-only">
        {site.role}. {site.tagline}
      </p>
      <noscript>
        <p>
          This site is a scroll story that needs JavaScript.{" "}
          <a href="/details">Read the plain version</a>
        </p>
      </noscript>
      <StoryShell />
    </main>
  );
}
