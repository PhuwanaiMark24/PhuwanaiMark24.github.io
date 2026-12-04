"use client";

import { useActionState } from "react";
import { CheckCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Field from "@/components/ui/Field";
import { contactCopy } from "@/content/contact";
import { site } from "@/content/site";
import { sendMessage, type ContactState } from "@/lib/contact-action";

const initialState: ContactState = { status: "idle" };

// The Contact form (GLOSSARY "Contact form", DESIGN.md §8 Form controls).
// A Client Component because useActionState is a hook. The form still sends
// before JavaScript loads: `action` is a Server Action.
export default function ContactForm() {
  // state: what the last send returned. pending: true while a send runs.
  const [state, formAction, pending] = useActionState(
    sendMessage,
    initialState,
  );

  // After a wrong send, refill what the Visitor typed and show the errors.
  // React resets the form after each send, back to these default values.
  const invalid = state.status === "invalid" ? state : undefined;
  const values = invalid?.values;
  const errors = invalid?.errors;

  // Whole-form problems, shown in red with a mailto link to the Owner.
  let alertText: string | undefined;
  if (state.status === "failed") alertText = contactCopy.failed;
  if (state.status === "rate-limited") alertText = contactCopy.rateLimited;

  return (
    // noValidate: the server's Zod errors are the only error messages.
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {/* Honeypot (DESIGN.md §8): moved off-screen (sr-only) and skipped by
          screen readers (aria-hidden), with no Tab stop and no autofill.
          People leave it empty; bots that fill every field don't. */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="field-website">Website</label>
        <input
          type="text"
          id="field-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        defaultValue={values?.name}
        error={errors?.name}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={values?.email}
        error={errors?.email}
      />
      <Field
        label="Message"
        name="message"
        multiline
        defaultValue={values?.message}
        error={errors?.message}
      />
      <Checkbox
        name="consent"
        defaultChecked={values?.consent}
        error={errors?.consent}
        label={
          <>
            I agree to the{" "}
            <a
              href="/privacy"
              className="text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              privacy policy
            </a>
            .
          </>
        }
      />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send"}
        </Button>
      </div>

      {/* Always in the page, so screen readers announce text put into it. */}
      <div role="status">
        {state.status === "success" && (
          <p className="flex items-start gap-2 text-body text-text">
            <CheckCircle
              size={20}
              aria-hidden="true"
              className="mt-1 shrink-0 text-accent"
            />
            {contactCopy.success}
          </p>
        )}
      </div>

      {alertText && (
        <p role="alert" className="text-body text-danger">
          {alertText}{" "}
          <a
            href={`mailto:${site.email}`}
            className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {site.email}
          </a>
          .
        </p>
      )}
    </form>
  );
}
