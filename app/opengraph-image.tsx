import { ImageResponse } from "next/og";
import { site } from "@/content/site";

// The picture shown when the link is shared. Made once at build time (nothing
// here reads the network or the request), so the page stays static.
// The name is the one the Owner gave for this picture.
const name = "Phuwanai Aphichitpongchai";
export const alt = `${name}, ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Colors copied from the tokens in app/globals.css @theme (ImageResponse cannot
// read CSS variables or Tailwind classes, so the values are written out here).
const colors = {
  bg: "#0b0d12", // --color-bg
  text: "#e6e8ec", // --color-text
  muted: "#9aa3b2", // --color-text-muted
  accent: "#60a5fa", // --color-accent
};

// The font is the one built into ImageResponse: no font file is in the project
// and nothing is loaded from the internet.
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          backgroundColor: colors.bg,
          borderLeft: `16px solid ${colors.accent}`,
        }}
      >
        <div style={{ fontSize: 80, fontWeight: 700, color: colors.text, lineHeight: 1.1 }}>
          {name}
        </div>
        <div style={{ marginTop: 24, fontSize: 40, color: colors.accent }}>{site.role}</div>
        <div style={{ marginTop: 32, fontSize: 32, color: colors.muted, lineHeight: 1.4 }}>
          {site.tagline}
        </div>
      </div>
    ),
    { ...size },
  );
}
