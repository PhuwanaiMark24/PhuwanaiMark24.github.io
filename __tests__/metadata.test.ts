// Share-link metadata: the Open Graph and Twitter fields in the root layout and
// the size of the generated share image. og:image itself is added by Next from
// app/opengraph-image.tsx (checked in the build output by hand).
import { expect, test, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "inter" }),
  JetBrains_Mono: () => ({ variable: "mono" }),
}));

import { metadata } from "@/app/layout";
import * as ogImage from "@/app/opengraph-image";
import { metadata as styleguideMetadata } from "@/app/styleguide/page";
import { site } from "@/content/site";

test("the root metadata has Open Graph and Twitter fields from the existing title and tagline", () => {
  expect(metadata.openGraph).toMatchObject({
    title: metadata.title,
    description: site.tagline,
    type: "website",
    siteName: site.name,
  });
  expect(metadata.twitter).toMatchObject({ card: "summary_large_image", description: site.tagline });
  expect(metadata.metadataBase).toBeInstanceOf(URL);
});

test("the share image is 1200x630 PNG with alt text", () => {
  expect(ogImage.size).toEqual({ width: 1200, height: 630 });
  expect(ogImage.contentType).toBe("image/png");
  expect(ogImage.alt.length).toBeGreaterThan(0);
  expect(typeof ogImage.default).toBe("function");
});

test("/styleguide stays noindex", () => {
  expect(styleguideMetadata.robots).toMatchObject({ index: false });
});
