import ContactForm from "@/components/ContactForm";
import Button from "@/components/ui/Button";
import GithubIcon from "@/components/ui/GithubIcon";
import Section from "@/components/ui/Section";
import { site } from "@/content/site";

// Contact Section: the Contact form, then email (opens the Visitor's mail
// app), GitHub and Resume. Large screen: form left, buttons stacked right.
// Mobile: form first, then the buttons.
// Optional props let the Skip the tour page use its own heading and intro.
type ContactProps = {
  title?: string;
  intro?: string;
};

export default function Contact({ title = "Contact", intro }: ContactProps) {
  return (
    <Section id="contact" title={title}>
      {intro && <p className="mb-8 max-w-prose text-body text-text-muted">{intro}</p>}
      <div className="grid gap-8 md:grid-cols-2">
        <ContactForm />
        <div className="flex flex-wrap gap-4 md:flex-col md:items-start">
          <Button href="/resume.pdf" download>
            Download resume
          </Button>
          <Button variant="secondary" href={`mailto:${site.email}`}>
            {site.email}
          </Button>
          <Button variant="ghost" href={site.githubUrl}>
            {/* Decorative: the visible text "GitHub" names the link. */}
            <GithubIcon size={16} />
            GitHub
          </Button>
        </div>
      </div>
    </Section>
  );
}
