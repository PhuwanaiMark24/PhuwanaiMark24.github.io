import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Container from "@/components/ui/Container";
import Navbar from "@/components/ui/Navbar";
import { privacyIntro, privacyTopics } from "@/content/privacy";
import { skipNavLinks } from "@/content/story";

// Privacy page (GLOSSARY "Privacy page", BRIEF §7.1). Static and indexable.
// Not a Section and not linked from the Navbar; the Contact form links here.
export const metadata: Metadata = {
  title: "Privacy",
};

export default function Privacy() {
  return (
    <>
      <Navbar links={skipNavLinks} />
      <main>
        <Container>
          <div className="max-w-prose py-12 md:py-24">
            <h1 className="text-h1">Privacy</h1>
            <p className="mt-4 text-body text-text-muted">{privacyIntro}</p>
            {privacyTopics.map((topic) => (
              <div key={topic.title} className="mt-8">
                <h2 className="text-h3">{topic.title}</h2>
                <p className="mt-2 text-body text-text-muted">{topic.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
