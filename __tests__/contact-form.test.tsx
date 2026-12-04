// Seam A: render the home page, fill in the Contact form, send it, and check
// what the Visitor sees. The real Server Action and the real Zod schema run.
// Only the message store (lib/db) is mocked: no test talks to a real database.
import { afterEach, expect, test, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import Home from "@/app/page";
import { contactCopy } from "@/content/contact";
import { site } from "@/content/site";
import { saveMessage } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  saveMessage: vi.fn(),
}));

const saveMessageMock = vi.mocked(saveMessage);

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

const validInput = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
  consent: true,
};

type FormInput = typeof validInput;

function contactSection() {
  return screen.getByRole("region", { name: "Contact" });
}

// Types into each field the way a Visitor would, then presses Send.
function fillAndSend(input: FormInput) {
  const contact = contactSection();
  fireEvent.change(within(contact).getByLabelText("Name"), {
    target: { value: input.name },
  });
  fireEvent.change(within(contact).getByLabelText("Email"), {
    target: { value: input.email },
  });
  fireEvent.change(within(contact).getByLabelText("Message"), {
    target: { value: input.message },
  });
  const consent = within(contact).getByRole("checkbox");
  if ((consent as HTMLInputElement).checked !== input.consent) {
    fireEvent.click(consent);
  }
  fireEvent.click(within(contact).getByRole("button", { name: "Send" }));
}

// The error text tied to a field through aria-describedby.
function errorFor(field: HTMLElement) {
  const errorId = field.getAttribute("aria-describedby");
  return errorId ? document.getElementById(errorId)?.textContent : undefined;
}

test("Contact form has labelled Name, Email and Message fields and a consent checkbox linking to /privacy", () => {
  render(<Home />);
  const contact = contactSection();

  expect(within(contact).getByLabelText("Name")).toBeTruthy();
  expect(within(contact).getByLabelText("Email")).toBeTruthy();
  expect(within(contact).getByLabelText("Message")).toBeTruthy();

  const consent = within(contact).getByRole("checkbox");
  const consentLabel = consent.closest("div")!;
  const privacyLink = within(consentLabel).getByRole("link");
  expect(privacyLink.getAttribute("href")).toBe("/privacy");
  expect(consent.getAttribute("name")).toBe("consent");
});

test("Contact Section still has the mailto, Resume and GitHub links next to the form", () => {
  render(<Home />);
  const contact = contactSection();

  expect(
    within(contact).getByRole("link", { name: site.email }).getAttribute("href"),
  ).toBe(`mailto:${site.email}`);
  expect(
    within(contact)
      .getByRole("link", { name: "Download resume" })
      .getAttribute("href"),
  ).toBe("/resume.pdf");
  expect(
    within(contact).getByRole("link", { name: "GitHub" }).getAttribute("href"),
  ).toBe(site.githubUrl);
});

test.each([
  {
    case: "empty name",
    input: { ...validInput, name: "   " },
    label: "Name",
    error: "Please enter your name.",
  },
  {
    case: "bad email",
    input: { ...validInput, email: "ada@" },
    label: "Email",
    error: "Please enter a valid email.",
  },
  {
    case: "Message too short",
    input: { ...validInput, message: "Hi there" },
    label: "Message",
    error: "Please write at least 10 characters.",
  },
  {
    case: "Message too long",
    input: { ...validInput, message: "a".repeat(2001) },
    label: "Message",
    error: "Please keep it under 2,000 characters.",
  },
])(
  "$case: shows its own error under the field, keeps the typed values, saves nothing",
  async ({ input, label, error }) => {
    render(<Home />);
    fillAndSend(input);

    const contact = contactSection();
    const field = within(contact).getByLabelText(label);
    await waitFor(() => expect(field.getAttribute("aria-invalid")).toBe("true"));
    expect(errorFor(field)).toBe(error);

    // Only the wrong field is marked.
    const invalid = within(contact)
      .getAllByRole("textbox")
      .filter((box) => box.getAttribute("aria-invalid") === "true");
    expect(invalid).toEqual([field]);

    // What the Visitor typed is still there.
    expect((within(contact).getByLabelText("Name") as HTMLInputElement).value).toBe(input.name);
    expect((within(contact).getByLabelText("Email") as HTMLInputElement).value).toBe(input.email);
    expect((within(contact).getByLabelText("Message") as HTMLTextAreaElement).value).toBe(input.message);
    expect((within(contact).getByRole("checkbox") as HTMLInputElement).checked).toBe(true);

    expect(saveMessageMock).not.toHaveBeenCalled();
  },
);

test("unchecked consent shows the consent error, keeps the typed values and saves nothing", async () => {
  render(<Home />);
  fillAndSend({ ...validInput, consent: false });

  const contact = contactSection();
  const consent = within(contact).getByRole("checkbox");
  await waitFor(() => expect(consent.getAttribute("aria-invalid")).toBe("true"));
  expect(errorFor(consent)).toBe("Please agree to the privacy policy to send.");
  expect((within(contact).getByLabelText("Name") as HTMLInputElement).value).toBe(validInput.name);
  expect(saveMessageMock).not.toHaveBeenCalled();
});

test("a valid send saves the trimmed values once and shows the success message", async () => {
  saveMessageMock.mockResolvedValue(undefined);
  render(<Home />);
  fillAndSend({
    ...validInput,
    name: "  Ada Lovelace  ",
    email: " ada@example.com ",
    message: "  Hello, I would like to talk about a project.  ",
  });

  const status = await within(contactSection()).findByRole("status");
  await waitFor(() => expect(status.textContent).toContain(contactCopy.success));

  expect(saveMessageMock).toHaveBeenCalledTimes(1);
  expect(saveMessageMock).toHaveBeenCalledWith({
    name: "Ada Lovelace",
    email: "ada@example.com",
    message: "Hello, I would like to talk about a project.",
  });
});

test("while sending, the button says Sending… and is disabled", async () => {
  // Saving waits until the test calls finishSaving, so the form stays pending.
  let finishSaving = () => {};
  saveMessageMock.mockReturnValue(
    new Promise<void>((resolve) => {
      finishSaving = resolve;
    }),
  );
  render(<Home />);
  fillAndSend(validInput);

  const button = await within(contactSection()).findByRole("button", {
    name: "Sending…",
  });
  expect((button as HTMLButtonElement).disabled).toBe(true);

  // Let the send finish: React holds later actions until this one ends.
  finishSaving();
  await within(contactSection()).findByRole("button", { name: "Send" });
});

test("when saving fails, the failure message and a mailto link appear", async () => {
  saveMessageMock.mockRejectedValue(new Error("database is down"));
  // The action logs the error for Vercel logs; keep the test output clean.
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(<Home />);
  fillAndSend(validInput);

  const alert = await within(contactSection()).findByRole("alert");
  expect(alert.textContent).toContain(contactCopy.failed);
  const mailto = within(alert).getByRole("link");
  expect(mailto.getAttribute("href")).toBe(`mailto:${site.email}`);
  expect(saveMessageMock).toHaveBeenCalledTimes(1);
});
