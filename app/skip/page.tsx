import type { Metadata } from "next";
import Link from "next/link";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Card from "@/components/ui/Card";
import Container from "@/components/ui/Container";
import Navbar from "@/components/ui/Navbar";
import Section from "@/components/ui/Section";
import { site } from "@/content/site";
import {
  beliefs,
  certificate,
  certificateImage,
  howIWorkCard,
  intoCards,
  shelfQuote,
  skipNavLinks,
  storyContact,
  storyProjects,
  timeline,
} from "@/content/story";

// "Skip the tour": every round-1 item of the story as a still page. It is also
// the fallback for Visitors with JavaScript off. v1 Tokens and components only,
// nothing from components/story/ (DESIGN-v2 §1). Static and indexable.
export const metadata: Metadata = {
  title: "Skip the tour",
};

export default function Skip() {
  return (
    <>
      <Navbar links={skipNavLinks} />
      <main>
        <Container>
          <div className="pt-12 md:pt-24">
            <h1 className="text-display-sm md:text-display">{site.name}</h1>
            <p className="mt-2 text-h3">{site.role}</p>
            <p className="mt-4">
              <Link
                href="/"
                className="text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Back to the story
              </Link>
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
