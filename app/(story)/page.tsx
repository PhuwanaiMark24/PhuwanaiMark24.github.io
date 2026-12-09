import type { Metadata } from "next";
import StoryShell from "@/components/story/StoryShell";
import { site } from "@/content/site";
import { loaderImageAlt } from "@/content/story";

// Open Graph: the card a chat app or social site shows for a shared link.
// Only the home page has it (the root layout keeps title and description for
// every page). `metadataBase` is the Production URL, so the relative image
// path becomes a full URL. The image is a room photo that is already served.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  openGraph: {
    title: `${site.name} — ${site.role}`,
    description: site.tagline,
    type: "website",
    images: [
      {
        url: "/story/rooms/room-1-morning.webp",
        width: 2560,
        height: 1429,
        alt: loaderImageAlt,
      },
    ],
  },
};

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
          <a href="/skip">Read the plain version</a>
        </p>
      </noscript>
      <StoryShell />
    </main>
  );
}
