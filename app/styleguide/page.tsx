import type { Metadata } from "next";
import Button, { type ButtonVariant } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import Container from "@/components/ui/Container";
import Field from "@/components/ui/Field";
import Navbar from "@/components/ui/Navbar";
import Section from "@/components/ui/Section";
import GithubIcon from "@/components/ui/GithubIcon";
import Tag from "@/components/ui/Tag";
import { skipNavLinks } from "@/content/story";

// Dev-facing page for checking Tokens and Base components by eye (DESIGN.md §11).
// Not linked from the Navbar and hidden from search engines.
export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false },
};

// Tailwind only generates classes it finds as full strings in source code,
// so each entry spells out its whole class name (never build it like `bg-${name}`).
// Values are copied from app/globals.css @theme so they can be compared by eye.

const colors = [
  { name: "bg", value: "#0b0d12", className: "bg-bg" },
  { name: "surface", value: "#12151c", className: "bg-surface" },
  { name: "surface-2", value: "#1a1e27", className: "bg-surface-2" },
  { name: "border", value: "#262b36", className: "bg-border" },
  { name: "border-strong", value: "#353b48", className: "bg-border-strong" },
  { name: "text", value: "#e6e8ec", className: "bg-text" },
  { name: "text-muted", value: "#9aa3b2", className: "bg-text-muted" },
  { name: "text-subtle", value: "#6b7280", className: "bg-text-subtle" },
  { name: "accent", value: "#60a5fa", className: "bg-accent" },
  { name: "accent-strong", value: "#2563eb", className: "bg-accent-strong" },
  {
    name: "accent-strong-hover",
    value: "#1d4ed8",
    className: "bg-accent-strong-hover",
  },
  { name: "on-accent", value: "#ffffff", className: "bg-on-accent" },
  { name: "danger", value: "#f87171", className: "bg-danger" },
];

const textSizes = [
  { name: "display", value: "48px / 1.1 / 600", className: "text-display" },
  { name: "display-sm", value: "36px / 1.1 / 600", className: "text-display-sm" },
  { name: "h1", value: "32px / 1.2 / 600", className: "text-h1" },
  { name: "h2", value: "24px / 1.3 / 600", className: "text-h2" },
  { name: "h3", value: "20px / 1.4 / 500", className: "text-h3" },
  { name: "body", value: "16px / 1.6 / 400", className: "text-body" },
  { name: "small", value: "14px / 1.5 / 400", className: "text-small" },
  { name: "caption", value: "12px / 1.4 / 500", className: "text-caption" },
];

const spacings = [
  { name: "0", value: "0px", className: "w-0" },
  { name: "1", value: "4px", className: "w-1" },
  { name: "2", value: "8px", className: "w-2" },
  { name: "4", value: "16px", className: "w-4" },
  { name: "6", value: "24px", className: "w-6" },
  { name: "8", value: "32px", className: "w-8" },
  { name: "12", value: "48px", className: "w-12" },
  { name: "16", value: "64px", className: "w-16" },
  { name: "24", value: "96px", className: "w-24" },
];

const radii = [
  { name: "sm", value: "4px", className: "rounded-sm" },
  { name: "md", value: "8px", className: "rounded-md" },
  { name: "lg", value: "12px", className: "rounded-lg" },
  { name: "full", value: "9999px", className: "rounded-full" },
];

// Story tokens (docs/v2/DESIGN-v2.md). Swatches only: the story fonts are not
// loaded here, so this page does not download them.
const storyColors = [
  { name: "paper", value: "#fbf6e8", className: "bg-paper" },
  { name: "ink", value: "#1f2433", className: "bg-ink" },
  { name: "tape", value: "#f2b04c / 75%", className: "bg-tape" },
  { name: "sticky-yellow", value: "#ffe88a", className: "bg-sticky-yellow" },
  { name: "sticky-blue", value: "#a8d6f5", className: "bg-sticky-blue" },
  { name: "sticky-pink", value: "#f5b8c9", className: "bg-sticky-pink" },
  { name: "sticky-green", value: "#bfe3b5", className: "bg-sticky-green" },
  { name: "stamp", value: "#b82438", className: "bg-stamp" },
  { name: "void", value: "#121212", className: "bg-void" },
  { name: "void-mono", value: "#171717", className: "bg-void-mono" },
  { name: "rule", value: "#9ec7eb / 70%", className: "bg-rule" },
];

const storyTilts = [
  { name: "tilt-left-lg", value: "-3deg", className: "tilt-left-lg" },
  { name: "tilt-left", value: "-2deg", className: "tilt-left" },
  { name: "tilt-left-sm", value: "-1deg", className: "tilt-left-sm" },
  { name: "tilt-right-sm", value: "1deg", className: "tilt-right-sm" },
  { name: "tilt-right", value: "2deg", className: "tilt-right" },
  { name: "tilt-right-lg", value: "3deg", className: "tilt-right-lg" },
];

const buttonVariants: ButtonVariant[] = ["primary", "secondary", "ghost"];

// Real Stack of this site plus the In progress status (spec: Content model).
const tagSamples = ["Next.js", "TypeScript", "Tailwind CSS", "In progress"];

// Shared label for a Token: its name, then its value in muted mono.
function TokenLabel({ name, value }: { name: string; value: string }) {
  return (
    <p className="text-small">
      <span className="font-mono">{name}</span>{" "}
      <span className="font-mono text-text-muted">{value}</span>
    </p>
  );
}

export default function StyleguidePage() {
  return (
    <main>
      <Container>
        <div className="pt-12 md:pt-24">
          <h1 className="text-display-sm md:text-display">Styleguide</h1>
          <p className="mt-4 max-w-prose text-body text-text-muted">
            Every Token and Base component from DESIGN.md, for checking by eye.
          </p>
        </div>

        <Section id="color" title="Color">
          <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {colors.map((color) => (
              <li key={color.name}>
                <div
                  className={`h-16 rounded-md border border-border ${color.className}`}
                />
                <div className="mt-2">
                  <TokenLabel name={color.name} value={color.value} />
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="story-tokens" title="Story tokens">
          <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {storyColors.map((color) => (
              <li key={color.name}>
                <div
                  className={`h-16 rounded-md border border-border ${color.className}`}
                />
                <div className="mt-2">
                  <TokenLabel name={color.name} value={color.value} />
                </div>
              </li>
            ))}
          </ul>
          <h3 className="mt-12 text-h3">Shadow and tilt</h3>
          <ul className="mt-6 grid grid-cols-2 gap-8 md:grid-cols-4">
            <li>
              <div className="h-16 rounded-sm bg-paper shadow-paper" />
              <div className="mt-2">
                <TokenLabel name="shadow-paper" value="y10 blur22 -2 / 30%" />
              </div>
            </li>
            {storyTilts.map((tilt) => (
              <li key={tilt.name}>
                <div className={`h-16 rounded-sm bg-paper ${tilt.className}`} />
                <div className="mt-2">
                  <TokenLabel name={tilt.name} value={tilt.value} />
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="text-size" title="Text size">
          <ul className="flex flex-col gap-6">
            {textSizes.map((size) => (
              <li key={size.name}>
                <TokenLabel name={size.name} value={size.value} />
                <p className={size.className}>Frontend Developer</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="spacing" title="Spacing">
          <ul className="flex flex-col gap-4">
            {spacings.map((spacing) => (
              <li key={spacing.name} className="flex items-center gap-4">
                <div className={`h-4 shrink-0 bg-accent ${spacing.className}`} />
                <TokenLabel name={spacing.name} value={spacing.value} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="radius" title="Radius">
          <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {radii.map((radius) => (
              <li key={radius.name}>
                <div
                  className={`size-16 border border-border-strong bg-surface-2 ${radius.className}`}
                />
                <div className="mt-2">
                  <TokenLabel name={radius.name} value={radius.value} />
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="shadow" title="Shadow">
          <div className="h-16 w-full rounded-lg border border-border bg-surface shadow-card md:w-1/2" />
          <div className="mt-2">
            <TokenLabel name="card" value="0 1px 2px rgb(0 0 0 / 0.4)" />
          </div>
        </Section>

        <Section id="layout" title="Layout">
          <TokenLabel name="container-page" value="1120px (max-w-page)" />
        </Section>

        <Section id="button" title="Button">
          <ul className="flex flex-col gap-6">
            {buttonVariants.map((variant) => (
              <li key={variant}>
                <p className="font-mono text-small">{variant}</p>
                <div className="mt-2 flex flex-wrap gap-4">
                  <Button variant={variant} href="#button">
                    {variant} link
                  </Button>
                  <Button variant={variant}>{variant} button</Button>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="tag" title="Tag">
          <ul className="flex flex-wrap gap-2">
            {tagSamples.map((tag) => (
              <li key={tag}>
                <Tag>{tag}</Tag>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="card" title="Card">
          <div className="md:w-1/2">
            <Card>
              <h3 className="text-h2">Card</h3>
              <p className="mt-2 text-small text-text-muted">
                surface, border, radius lg, padding 4 / md:6, shadow card. No
                hover state.
              </p>
            </Card>
          </div>
        </Section>

        <Section id="container" title="Container">
          <p className="max-w-prose text-small text-text-muted">
            The outline is the full width; the filled bar is the content area
            inside the side padding.
          </p>
          <div className="mt-4 border border-dashed border-border-strong">
            <Container>
              <div className="h-8 bg-surface-2" />
            </Container>
          </div>
        </Section>

        <Section id="navbar" title="Navbar">
          <p className="max-w-prose text-small text-text-muted">
            Links go to the home page Sections. The Owner&apos;s name shows
            from md up. The blocks on this page are laid
            out with the Section component.
          </p>
          <div className="mt-4 border border-dashed border-border-strong">
            <Navbar links={skipNavLinks} />
          </div>
        </Section>

        <Section id="field" title="Field">
          {/* Not inside a <form>: these only show the states. */}
          <div className="flex flex-col gap-6 md:w-1/2">
            <Field label="Default" name="styleguide-default" />
            <Field
              label="With error"
              name="styleguide-error"
              defaultValue="ada@"
              error="Please enter a valid email."
            />
            <Field label="Multiline" name="styleguide-multiline" multiline />
          </div>
        </Section>

        <Section id="checkbox" title="Checkbox">
          <div className="flex flex-col gap-6 md:w-1/2">
            <Checkbox
              name="styleguide-checkbox"
              label={
                <>
                  Label with a{" "}
                  <a
                    href="#checkbox"
                    className="text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    link
                  </a>
                </>
              }
            />
            <Checkbox
              name="styleguide-checkbox-error"
              label="With error"
              error="Please agree to the privacy policy to send."
            />
          </div>
        </Section>

        <Section id="github-icon" title="GitHub icon">
          <ul className="flex flex-wrap items-center gap-8">
            <li className="flex items-center gap-2">
              <GithubIcon size={16} />
              <TokenLabel name="size" value="16 (decorative)" />
            </li>
            <li className="flex items-center gap-2">
              <GithubIcon size={20} />
              <TokenLabel name="size" value="20 (decorative)" />
            </li>
            {/* Demo of the label prop. In real UI, label only icon-only links. */}
            <li className="flex items-center gap-2">
              <GithubIcon size={20} aria-label="GitHub" />
              <TokenLabel name="aria-label" value="GitHub" />
            </li>
          </ul>
        </Section>
      </Container>
    </main>
  );
}
