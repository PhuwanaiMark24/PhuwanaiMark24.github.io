import type { Metadata } from "next";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Card from "@/components/ui/Card";
import Container from "@/components/ui/Container";
import Navbar from "@/components/ui/Navbar";
import Section from "@/components/ui/Section";
import { codeUrls } from "@/content/projects";
import { site } from "@/content/site";
import {
  beliefs,
  book,
  certificate,
  certificateImage,
  howIWorkCard,
  intoCards,
  shelfFrames,
  shelfLogo,
  shelfQuote,
  backToStory,
  skipNavLinks,
  stainedFrames,
  stainedLabels,
  stainedQuote,
  storyContact,
  storyProjects,
  timeline,
  viewCodeAriaLabel,
  viewCodeLabel,
} from "@/content/story";

// "Skip the tour": every round-1 item of the story as a still page. It is also
// the fallback for Visitors with JavaScript off. v1 Tokens and components only,
// nothing from components/story/ (DESIGN-v2 §1). Static and indexable.
export const metadata: Metadata = {
  title: "Skip the tour",
};

export default function Details() {
  return (
    <>
      <Navbar links={skipNavLinks} />
      <main>
        <Container>
          <div className="pt-12 md:pt-24">
            <h1 className="text-display-sm md:text-display">{site.name}</h1>
            <p className="mt-2 text-h3">{site.role}</p>
            <p className="mt-4">
              {/* A plain <a>, not next/link: a full page load, so the story
                  always starts again from its very first screen. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/"
                aria-label={backToStory.ariaLabel}
                className="text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {backToStory.label}
              </a>
            </p>
          </div>

          <Section id="built" title="What I've built">
            <ul className="grid gap-6 md:grid-cols-3">
              {storyProjects.map((project) => (
                <li key={project.title}>
                  <Card>
                    <h3 className="text-h3">{project.title}</h3>
                    <p className="mt-2 text-body text-text-muted">
                      {project.text}
                    </p>
                    {codeUrls[project.title] && (
                      <a
                        href={codeUrls[project.title]}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={viewCodeAriaLabel(project.title)}
                        className="mt-2 inline-flex min-h-12 items-center gap-2 text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {viewCodeLabel}
                        <ExternalLink size={16} aria-hidden="true" />
                      </a>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="believe" title="I believe">
            <ul className="grid gap-4">
              {beliefs.map((belief) => (
                <li key={belief.text} className="text-body">
                  {belief.text}
                </li>
              ))}
            </ul>
          </Section>

          <Section id="into" title="What I'm into">
            <p className="text-body text-text-muted">{shelfQuote}</p>
            <ul className="mt-4 grid gap-6 md:grid-cols-2">
              {intoCards.map((card) => (
                <li key={card.label}>
                  <Card>
                    <p className="text-caption text-text-muted">{card.label}</p>
                    <p className="mt-2 text-body">{card.text}</p>
                  </Card>
                </li>
              ))}
            </ul>
            <h3 className="mt-12 text-h3">{shelfLogo.label}</h3>
            <p className="mt-2 text-body text-text-muted">{shelfLogo.description}</p>
            <Image
              src={shelfLogo.src}
              alt={shelfLogo.alt}
              width={shelfLogo.width}
              height={shelfLogo.height}
              loading="lazy"
              unoptimized
              className="mt-4 h-auto w-book-cover-w max-w-full"
            />
            <h3 className="mt-12 text-h3">The book I&apos;m reading</h3>
            <div className="mt-4">
              <Card>
                <div className="flex flex-col gap-4 md:flex-row">
                  <Image
                    src={book.src}
                    alt={book.alt}
                    width={book.width}
                    height={book.height}
                    loading="lazy"
                    unoptimized
                    className="h-auto w-book-cover-w max-w-full"
                  />
                  <div>
                    <p className="text-caption text-text-muted">{book.status}</p>
                    <h4 className="mt-1 text-h3">{book.title}</h4>
                    <p className="mt-2 text-body">{book.author}</p>
                    <p className="mt-2 text-body text-text-muted">{book.subtitle}</p>
                    {book.description.map((paragraph) => (
                      <p key={paragraph} className="mt-4 text-body">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
            <h3 className="mt-12 text-h3">{stainedLabels.story}</h3>
            <ol className="mt-4 grid gap-2 text-body">
              {stainedFrames.map((frame) => (
                <li key={frame.src}>{frame.caption}</li>
              ))}
            </ol>
            <Image
              src={stainedFrames[stainedFrames.length - 1].src}
              alt=""
              width={stainedFrames[stainedFrames.length - 1].width}
              height={stainedFrames[stainedFrames.length - 1].height}
              loading="lazy"
              unoptimized
              className="mt-4 h-auto w-full"
            />
            <div className="mt-4 grid gap-2 text-h3">
              {stainedQuote.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <h3 className="mt-12 text-h3">Photos from the shelf</h3>
            <ul className="mt-4 grid gap-6">
              {shelfFrames.map((frame) => (
                <li key={frame.id}>
                  <Card>
                    <h4 className="text-h3">{frame.title}</h4>
                    <p className="mt-2 text-body text-text-muted">{frame.intro}</p>
                    <ul className="mt-4 grid gap-4 md:grid-cols-3">
                      {frame.photos.map((photo) => (
                        <li key={photo.src}>
                          <Image
                            src={photo.src}
                            alt={photo.alt}
                            width={photo.width}
                            height={photo.height}
                            loading="lazy"
                            unoptimized
                            className="h-auto w-full"
                          />
                          {photo.caption && (
                            <p className="mt-2 text-small text-text-muted">{photo.caption}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </Card>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="work" title="How I work">
            <Card>
              <p className="text-body">{howIWorkCard.text}</p>
              <p className="mt-4 text-body text-text-muted">
                {certificate.event}, {certificate.where}. {certificate.stamp.join(" ")}.
              </p>
              <p className="mt-4">
                <a
                  href={certificateImage.src}
                  className="text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {certificateImage.buttonLabel}
                </a>
              </p>
            </Card>
          </Section>

          <Section id="been" title="Where I've been">
            <ol className="flex flex-col gap-6">
              {timeline.map((item) => (
                <li key={item.title}>
                  <Card>
                    <p className="text-small text-text-muted">{item.date}</p>
                    <h3 className="mt-1 text-h3">{item.title}</h3>
                    <p className="mt-2 text-body">{item.line}</p>
                    <p className="mt-4 text-body text-text-muted">
                      {item.long}
                    </p>
                  </Card>
                </li>
              ))}
            </ol>
          </Section>

          <Contact title={storyContact.title} intro={storyContact.text} />
        </Container>
      </main>
      <Footer />
    </>
  );
}
