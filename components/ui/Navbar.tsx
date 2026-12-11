import Container from "@/components/ui/Container";
import { site } from "@/content/site";

type NavLink = { label: string; href: string };

// Sticky, solid top bar (DESIGN.md §8). Server Component: no hamburger,
// no client state. The Owner's name shows from md up; links are always one row.
// `links` come from the page (see skipNavLinks in content/story.ts). Their
// hrefs must match the Section ids on the Skip the tour page.
export default function Navbar({ links }: { links: NavLink[] }) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-bg">
      <Container>
        <div className="flex h-16 items-center justify-end md:justify-between">
          <span className="hidden md:block">{site.name}</span>
          <nav aria-label="Main">
            <ul className="flex gap-4 text-small">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-text-muted transition-colors duration-150 ease-out hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </Container>
    </header>
  );
}
