// Scene 6, ticket 12: the form in the letter. Render the scene, fill in the
// three ink-line fields, send, and check what the Visitor sees. The real Server
// Action and the real Zod schema run. Only three boundaries are mocked, like in
// contact-form.test: the message store (lib/db), the owner notifier (lib/email)
// and the request headers (next/headers, for a fake IP). No test talks to a real
// database or sends a real email. The look (stamp squash, focus ring, no zoom on
// iOS) and the layout are checked by hand in Edge: see the ticket 12 report.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { headers } from "next/headers";
import SceneSix from "@/components/story/SceneSix";
import { contactCopy } from "@/content/contact";
import { site } from "@/content/site";
import { recordAttempt, saveMessage } from "@/lib/db";
import { notifyOwner } from "@/lib/email";

vi.mock("@/lib/db", () => ({
  recordAttempt: vi.fn(),
  saveMessage: vi.fn(),
}));
vi.mock("@/lib/email", () => ({
  notifyOwner: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: vi.fn(),
    context: (callback: () => void) => {
      callback();
      return { revert: vi.fn() };
    },
    to: vi.fn(),
    from: vi.fn(),
    set: vi.fn(),
    timeline: vi.fn(() => ({ to: vi.fn().mockReturnThis() })),
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: { create: vi.fn() },
}));
vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; loading?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        className={props.className}
        loading={props.loading as "lazy" | "eager" | undefined}
      />
    );
  }),
}));

const recordAttemptMock = vi.mocked(recordAttempt);
const saveMessageMock = vi.mocked(saveMessage);
const notifyOwnerMock = vi.mocked(notifyOwner);
const headersMock = vi.mocked(headers);

const fakeIp = "203.0.113.7";

function useIp(ip: string | null) {
  const requestHeaders = new Headers(ip ? { "x-forwarded-for": `${ip}, 10.0.0.1` } : {});
  headersMock.mockResolvedValue(requestHeaders as Awaited<ReturnType<typeof headers>>);
}

beforeEach(() => {
  vi.stubEnv("IP_HASH_SALT", "test-salt");
  useIp(fakeIp);
  window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  // A fake store that counts attempts per hash, like the real table does.
  const attempts = new Map<string, number>();
  recordAttemptMock.mockImplementation(async (ipHash) => {
    const count = (attempts.get(ipHash) ?? 0) + 1;
    attempts.set(ipHash, count);
    return count;
  });
});

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const validInput = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
  consent: true,
};
type FormInput = typeof validInput;

// The letter with its light on (reduced motion: the letter is there from the
// start, so no timers are needed).
function renderLetter() {
  return render(<SceneSix reducedMotion={true} />);
}
function letter() {
  return document.querySelector("[data-letter]") as HTMLElement;
}
function form() {
  return letter().querySelector("form") as HTMLFormElement;
}
function field(label: string) {
  return within(letter()).getByLabelText(label);
}
function consentBox() {
  return within(letter()).getByRole("checkbox") as HTMLInputElement;
}
function sendButton(name = "Send") {
  return within(letter()).getByRole("button", { name });
}

function fillAndSend(input: FormInput) {
  fireEvent.change(field("your name"), { target: { value: input.name } });
  fireEvent.change(field("your email"), { target: { value: input.email } });
  fireEvent.change(field("say something…"), { target: { value: input.message } });
  if (consentBox().checked !== input.consent) fireEvent.click(consentBox());
  fireEvent.click(sendButton());
}

function errorFor(element: HTMLElement) {
  const errorId = element.getAttribute("aria-describedby");
  return errorId ? document.getElementById(errorId)?.textContent : undefined;
}

// Fails the test if anything logged contains the Visitor's name, email or
// Message. Logs go to Vercel, so they must hold only general error text.
function expectNoVisitorDataIn(logSpy: { mock: { calls: unknown[][] } }) {
  const logged = logSpy.mock.calls.flat().map(String).join("\n");
  expect(logged).not.toContain(validInput.name);
  expect(logged).not.toContain(validInput.email);
  expect(logged).not.toContain(validInput.message);
}

// --- What is in the letter ---

test("the form has three labelled fields (the label above the line, not a placeholder) and a consent checkbox", () => {
  renderLetter();

  const name = field("your name") as HTMLInputElement;
  const email = field("your email") as HTMLInputElement;
  const message = field("say something…");
  expect(name.tagName).toBe("INPUT");
  expect(name.getAttribute("name")).toBe("name");
  expect(name.getAttribute("autocomplete")).toBe("name");
  expect(email.type).toBe("email");
  expect(email.getAttribute("name")).toBe("email");
  expect(email.getAttribute("autocomplete")).toBe("email");
  expect(message.tagName).toBe("TEXTAREA");
  expect(message.getAttribute("name")).toBe("message");
  // Real <label>s, so the name stays when the field is filled; no placeholder.
  for (const element of [name, email, message]) {
    expect(element.hasAttribute("placeholder")).toBe(false);
    expect(element.id).toMatch(/^letter-/);
  }
  expect(consentBox().getAttribute("name")).toBe("consent");
  expect(form().hasAttribute("novalidate")).toBe(true);
});

test("the consent label says 'I accept the privacy policy' and the link opens /privacy in a new tab", () => {
  renderLetter();

  expect(within(letter()).getByRole("checkbox", { name: "I accept the privacy policy" })).toBeTruthy();
  const link = within(letter()).getByRole("link", { name: "privacy policy" });
  expect(link.getAttribute("href")).toBe("/privacy");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  expect(link.className).toContain("focus-visible:outline-ink");
});

test("the Send button is a stamp: a real submit button named 'Send', with a decorative arrow icon (no arrow character)", () => {
  renderLetter();

  const button = sendButton() as HTMLButtonElement;
  expect(button.type).toBe("submit");
  expect(button.textContent).toBe("Send");
  expect(button.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  expect(button.textContent).not.toContain("→");
  expect(button.className).toContain("bg-stamp");
});

test("the letter's links stay where they were: email, GitHub and resume.pdf, all before the form", () => {
  renderLetter();

  const email = within(letter()).getByRole("link", { name: site.email });
  const github = within(letter()).getByRole("link", { name: "github.com/PhuwanaiMark24" });
  const resume = within(letter()).getByRole("link", { name: /resume\.pdf/ });
  expect(email.getAttribute("href")).toBe(`mailto:${site.email}`);
  expect(github.getAttribute("href")).toBe(site.githubUrl);
  for (const link of [email, github, resume]) {
    expect(link.compareDocumentPosition(form()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
});

test("the form is inside the letter's inert box, so before the light nothing in it can be reached", () => {
  render(<SceneSix reducedMotion={false} />);

  const wrap = document.querySelector("[data-letter-wrap]") as HTMLElement;
  expect(wrap.hasAttribute("inert")).toBe(true);
  expect(wrap.contains(form())).toBe(true);
});

test("PDPA: the form sends only name, email, message, consent and the honeypot (BRIEF §7.1), nothing else", () => {
  renderLetter();

  const names = [...form().elements]
    .map((element) => element.getAttribute("name"))
    .filter(Boolean)
    .sort();
  expect(names).toEqual(["consent", "email", "message", "name", "website"]);
});

// --- Wrong input ---

test.each([
  { case: "empty name", input: { ...validInput, name: "   " }, label: "your name", error: "Please enter your name." },
  { case: "bad email", input: { ...validInput, email: "ada@" }, label: "your email", error: "Please enter a valid email." },
  {
    case: "Message too short",
    input: { ...validInput, message: "Hi there" },
    label: "say something…",
    error: "Please write at least 10 characters.",
  },
  {
    case: "Message too long",
    input: { ...validInput, message: "a".repeat(2001) },
    label: "say something…",
    error: "Please keep it under 2,000 characters.",
  },
])(
  "$case: its own error under the line (in stamp red), focus goes to it, the typed values stay, nothing is saved",
  async ({ input, label, error }) => {
    renderLetter();
    fillAndSend(input);

    const wrong = field(label);
    await waitFor(() => expect(wrong.getAttribute("aria-invalid")).toBe("true"));
    expect(errorFor(wrong)).toBe(error);
    expect(document.getElementById(wrong.getAttribute("aria-describedby")!)!.className).toContain("text-stamp");
    await waitFor(() => expect(document.activeElement).toBe(wrong));

    const marked = [...form().elements].filter((element) => element.getAttribute("aria-invalid") === "true");
    expect(marked).toEqual([wrong]);

    expect((field("your name") as HTMLInputElement).value).toBe(input.name);
    expect((field("your email") as HTMLInputElement).value).toBe(input.email);
    expect((field("say something…") as HTMLTextAreaElement).value).toBe(input.message);
    expect(consentBox().checked).toBe(true);

    expect(saveMessageMock).not.toHaveBeenCalled();
    // Fixing a typo must not use up one of the 3 attempts.
    expect(recordAttemptMock).not.toHaveBeenCalled();
  },
);

test("several wrong fields: all are marked, focus goes to the first one in reading order", async () => {
  renderLetter();
  fillAndSend({ ...validInput, name: "  ", email: "ada@" });

  await waitFor(() => expect(field("your name").getAttribute("aria-invalid")).toBe("true"));
  expect(field("your email").getAttribute("aria-invalid")).toBe("true");
  await waitFor(() => expect(document.activeElement).toBe(field("your name")));
});

test("no consent: the consent error shows (server wording), the box is marked, focus goes to it, values stay, nothing is saved", async () => {
  renderLetter();
  fillAndSend({ ...validInput, consent: false });

  await waitFor(() => expect(consentBox().getAttribute("aria-invalid")).toBe("true"));
  expect(errorFor(consentBox())).toBe("Please agree to the privacy policy to send.");
  await waitFor(() => expect(document.activeElement).toBe(consentBox()));
  expect((field("your name") as HTMLInputElement).value).toBe(validInput.name);
  expect(saveMessageMock).not.toHaveBeenCalled();
});

// --- A valid send ---

test("a valid send saves the trimmed values once, notifies the Owner once with the same Message, and says so in a status", async () => {
  saveMessageMock.mockResolvedValue(undefined);
  notifyOwnerMock.mockResolvedValue(undefined);
  renderLetter();
  fillAndSend({
    ...validInput,
    name: "  Ada Lovelace  ",
    email: " ada@example.com ",
    message: "  Hello, I would like to talk about a project.  ",
  });

  const status = await within(letter()).findByRole("status");
  await waitFor(() => expect(status.textContent).toContain(contactCopy.success));
  expect(status.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");

  const saved = {
    name: "Ada Lovelace",
    email: "ada@example.com",
    message: "Hello, I would like to talk about a project.",
  };
  expect(saveMessageMock).toHaveBeenCalledTimes(1);
  expect(saveMessageMock).toHaveBeenCalledWith(saved);
  expect(notifyOwnerMock).toHaveBeenCalledTimes(1);
  expect(notifyOwnerMock).toHaveBeenCalledWith(saved);
});

test("when notifying fails after saving, the success message still shows and the log has no Visitor data", async () => {
  saveMessageMock.mockResolvedValue(undefined);
  notifyOwnerMock.mockRejectedValue(new Error(`Invalid reply_to: ${validInput.email} (${validInput.name})`));
  const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  renderLetter();
  fillAndSend(validInput);

  const status = await within(letter()).findByRole("status");
  await waitFor(() => expect(status.textContent).toContain(contactCopy.success));
  expect(within(letter()).queryByRole("alert")).toBeNull();
  expect(saveMessageMock).toHaveBeenCalledTimes(1);
  expect(logSpy).toHaveBeenCalled();
  expectNoVisitorDataIn(logSpy);
});

test("while sending: 'Sending…', aria-disabled (not disabled, so focus stays), and a second send by click or Enter is ignored", async () => {
  // Saving waits until the test calls finishSaving, so the form stays pending.
  let finishSaving = () => {};
  saveMessageMock.mockReturnValue(
    new Promise<void>((resolve) => {
      finishSaving = resolve;
    }),
  );
  renderLetter();
  fillAndSend(validInput);

  const button = (await within(letter()).findByRole("button", { name: "Sending…" })) as HTMLButtonElement;
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(button.disabled).toBe(false);
  expect(button.querySelector("svg")).toBeNull();

  // A second click, and Enter inside a field (a browser answers Enter in a text
  // field with a submit event on the form).
  fireEvent.click(button);
  fireEvent.submit(form());
  fireEvent.submit(form());

  finishSaving();
  const again = await within(letter()).findByRole("button", { name: "Send" });
  expect(again.hasAttribute("aria-disabled") && again.getAttribute("aria-disabled") !== "false").toBe(false);
  await waitFor(() => expect(within(letter()).getByRole("status").textContent).toContain(contactCopy.success));

  expect(recordAttemptMock).toHaveBeenCalledTimes(1);
  expect(saveMessageMock).toHaveBeenCalledTimes(1);
  expect(notifyOwnerMock).toHaveBeenCalledTimes(1);
});

test("when saving fails: the failure text with a mailto link in an alert, no email is sent, the log has no Visitor data", async () => {
  saveMessageMock.mockRejectedValue(
    new Error(`Failed query: insert ... params: ${validInput.name},${validInput.email},${validInput.message}`),
  );
  const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  renderLetter();
  fillAndSend(validInput);

  const alert = await within(letter()).findByRole("alert");
  expect(alert.textContent).toContain(contactCopy.failed);
  expect(alert.className).toContain("text-stamp");
  expect(within(alert).getByRole("link").getAttribute("href")).toBe(`mailto:${site.email}`);
  expect(notifyOwnerMock).not.toHaveBeenCalled();
  expect(logSpy).toHaveBeenCalled();
  expectNoVisitorDataIn(logSpy);
});

// --- Spam protection ---

async function sendValidAndWait(expectedSaves: number) {
  fillAndSend(validInput);
  await waitFor(() => expect(recordAttemptMock.mock.calls.length).toBeGreaterThan(0));
  await within(letter()).findByRole("button", { name: "Send" });
  await waitFor(() => expect(saveMessageMock).toHaveBeenCalledTimes(expectedSaves));
}

function honeypot() {
  return form().querySelector<HTMLInputElement>('input[name="website"]')!;
}

test("the honeypot is hidden from people and screen readers, but not from bots", () => {
  renderLetter();
  const trap = honeypot();

  expect(trap.type).not.toBe("hidden");
  expect(trap.tabIndex).toBe(-1);
  expect(trap.getAttribute("autocomplete")).toBe("off");
  expect(trap.closest('[aria-hidden="true"]')).toBeTruthy();
  expect(
    within(letter())
      .getAllByRole("textbox")
      .some((box) => box.getAttribute("name") === "website"),
  ).toBe(false);
});

test("a filled honeypot shows success, but nothing is saved, sent or counted", async () => {
  renderLetter();
  fireEvent.change(honeypot(), { target: { value: "https://spam.example" } });
  fillAndSend(validInput);

  const status = await within(letter()).findByRole("status");
  await waitFor(() => expect(status.textContent).toContain(contactCopy.success));
  expect(recordAttemptMock).not.toHaveBeenCalled();
  expect(saveMessageMock).not.toHaveBeenCalled();
  expect(notifyOwnerMock).not.toHaveBeenCalled();
});

test("the store receives a 64-character hex hash of the IP, never the raw IP", async () => {
  renderLetter();
  await sendValidAndWait(1);

  const ipHash = recordAttemptMock.mock.calls[0][0];
  expect(ipHash).toMatch(/^[0-9a-f]{64}$/);
  expect(ipHash).not.toContain(fakeIp);
});

test("the 3rd send in an hour goes through; the 4th shows the too-many-messages text with a mailto link and saves nothing", async () => {
  const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  renderLetter();

  await sendValidAndWait(1);
  await sendValidAndWait(2);
  await sendValidAndWait(3);

  fillAndSend(validInput);
  const alert = await within(letter()).findByRole("alert");
  expect(alert.textContent).toContain(contactCopy.rateLimited);
  expect(alert.textContent).not.toContain(contactCopy.failed);
  expect(within(alert).getByRole("link").getAttribute("href")).toBe(`mailto:${site.email}`);
  expect(saveMessageMock).toHaveBeenCalledTimes(3);
  expect(notifyOwnerMock).toHaveBeenCalledTimes(3);
  expect(logSpy).not.toHaveBeenCalled();
});

test("without IP_HASH_SALT the send fails safely: failure message, nothing saved, sent or counted", async () => {
  vi.stubEnv("IP_HASH_SALT", "");
  const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  renderLetter();
  fillAndSend(validInput);

  const alert = await within(letter()).findByRole("alert");
  expect(alert.textContent).toContain(contactCopy.failed);
  expect(recordAttemptMock).not.toHaveBeenCalled();
  expect(saveMessageMock).not.toHaveBeenCalled();
  expect(notifyOwnerMock).not.toHaveBeenCalled();
  expectNoVisitorDataIn(logSpy);
  expect(logSpy.mock.calls.flat().map(String).join("\n")).not.toContain(fakeIp);
});

// --- The look, as far as a unit test can see it ---

test("the success status is always in the page (so a screen reader announces what is put into it), the alert only when needed", () => {
  renderLetter();

  expect(within(letter()).getByRole("status").textContent).toBe("");
  expect(within(letter()).queryByRole("alert")).toBeNull();
});

test("form controls have readable focus rings on paper (ink, not the pale accent) and 16px text so iOS does not zoom", () => {
  renderLetter();

  for (const control of [field("your name"), field("your email"), field("say something…"), consentBox(), sendButton()]) {
    expect(control.className, control.tagName).toContain("focus-visible:outline-ink");
    expect(control.className, control.tagName).not.toContain("outline-accent");
  }
  for (const control of [field("your name"), field("your email"), field("say something…")]) {
    expect(control.className).toContain("text-body");
    expect(control.className).toContain("border-ink/60");
  }
});

test("the form uses the light colour scheme (the page is dark: native controls, autofill and the checkbox would turn dark on the paper)", () => {
  renderLetter();

  expect(form().className).toContain("scheme-light");
  // The page itself sets the dark scheme, which is why the form must say otherwise.
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/color-scheme:\s*dark/);
});

test("every control keeps 96px (scroll-mb-24) clear below it when it is scrolled into view, so the fixed 'skip the tour' link never covers it", () => {
  renderLetter();

  const controls = [
    field("your name"),
    field("your email"),
    field("say something…"),
    consentBox(),
    within(letter()).getByRole("link", { name: "privacy policy" }),
    sendButton(),
  ];
  for (const control of controls) {
    expect(control.className.split(/\s+/), control.tagName).toContain("scroll-mb-24");
  }
});

test("the stamp squashes by CSS only (scale, no GSAP), not with reduced motion, and its transition is only on scale", () => {
  renderLetter();
  const classes = sendButton().className.split(/\s+/);

  expect(classes).toContain("transition-press");
  expect(classes).toContain("active:scale-90");
  expect(classes).toContain("aria-disabled:scale-90");
  expect(classes).toContain("motion-reduce:transition-none");
  expect(classes).toContain("motion-reduce:active:scale-100");
  expect(classes).toContain("motion-reduce:aria-disabled:scale-100");
  expect(classes).not.toContain("transition-all");
  expect(classes).not.toContain("transition");

  const css = readFileSync("app/globals.css", "utf8");
  const press = css.match(/@utility transition-press \{([^}]*)\}/)![1];
  expect(press).toMatch(/transition-property:\s*scale;/);
  expect(press).not.toMatch(/opacity|transform|rotate|translate|\ball\b/);
  expect(css).toMatch(/--spacing-stamp-w:\s*130px/);
  expect(css).toMatch(/--spacing-stamp-h:\s*60px/);
  expect(classes).toContain("w-stamp-w");
  expect(classes).toContain("h-stamp-h");
});

test("every numbered spacing class in the form exists in the theme (no p-3, w-20, ...), and the form adds no console call or storage", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const defined = new Set([...css.matchAll(/--spacing-(\d+):/g)].map((match) => match[1]));
  for (const file of ["components/story/LetterForm.tsx", "components/story/InkField.tsx"]) {
    const source = readFileSync(file, "utf8");
    const used = [
      ...source.matchAll(
        /(?:^|[\s"'`:])-?(?:p|px|py|pt|pb|pl|pr|m|mt|mb|ml|mr|mx|my|gap|w|h|size|top|left|right|bottom|inset|inset-x|inset-y)-(\d+)(?=[\s"'`])/g,
      ),
    ].map((match) => match[1]);
    expect(used.length, file).toBeGreaterThan(2);
    for (const number of used) expect(defined.has(number), `${file}: spacing ${number}`).toBe(true);

    // Nothing the Visitor types is logged or kept in the browser.
    expect(source, file).not.toMatch(/console\.|localStorage|sessionStorage|indexedDB|document\.cookie/);
    expect(source, file).not.toMatch(/transition-all|text-danger|outline-accent/);
  }
});
