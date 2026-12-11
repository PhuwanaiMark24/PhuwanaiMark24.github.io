"use client";

import { useActionState, useEffect, useRef, type FormEvent } from "react";
import { ArrowRight, CheckCircle } from "lucide-react";
import InkField from "@/components/story/InkField";
import { contactCopy } from "@/content/contact";
import { site } from "@/content/site";
import { letterForm } from "@/content/story";
import { sendMessage, type ContactState } from "@/lib/contact-action";

const initialState: ContactState = { status: "idle" };

const outline =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

// The form in the Contact letter (scene 6). It talks to the same Server Action
// as the form on /details (lib/contact-action.ts: honeypot, Zod, the 3 sends an
// hour limit, save, notify), and shows the same texts, in the letter's look.
// A Client Component because useActionState is a hook.
export default function LetterForm() {
  // state: what the last send returned. formAction: goes in <form action>.
  // pending: true while a send runs.
  const [state, formAction, pending] = useActionState(sendMessage, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  // After a wrong send, refill what the Visitor typed and show the errors.
  // React resets the form after each send, back to these default values.
  const invalid = state.status === "invalid" ? state : undefined;
  const values = invalid?.values;
  const errors = invalid?.errors;

  // A wrong send: move focus to the first wrong field, in reading order. The
  // error text under each field is tied to it, so a screen reader reads it as
  // the field gets focus. (Failed and too-many are role="alert": announced
  // by themselves, no focus move.)
  useEffect(() => {
    if (state.status !== "invalid") return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  // While a send runs, React would queue a second one (a second click, or
  // Enter in a field) and send twice. Cancel the submit instead.
  function ignoreWhileSending(event: FormEvent<HTMLFormElement>) {
    if (pending) event.preventDefault();
  }

  // Whole-form problems, shown in red with a mailto link to the Owner.
  let alertText: string | undefined;
  if (state.status === "failed") alertText = contactCopy.failed;
  if (state.status === "rate-limited") alertText = contactCopy.rateLimited;

  return (
    // noValidate: the server's Zod errors are the only error messages.
    <form
      ref={formRef}
      action={formAction}
      onSubmit={ignoreWhileSending}
      noValidate
      className="scheme-light flex flex-col gap-4"
    >
      {/* Honeypot: moved off-screen (sr-only) and skipped by screen readers
          (aria-hidden), with no Tab stop and no autofill. People leave it
          empty; bots that fill every field don't. */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="letter-website">Website</label>
        <input
          type="text"
          id="letter-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <InkField
        label={letterForm.nameLabel}
        name="name"
        autoComplete="name"
        defaultValue={values?.name}
        error={errors?.name}
      />
      <InkField
        label={letterForm.emailLabel}
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={values?.email}
        error={errors?.email}
      />
      <InkField
        label={letterForm.messageLabel}
        name="message"
        multiline
        defaultValue={values?.message}
        error={errors?.message}
      />

      <div>
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="letter-consent"
            name="consent"
            defaultChecked={values?.consent}
            aria-invalid={errors?.consent ? true : undefined}
            aria-describedby={errors?.consent ? "letter-consent-error" : undefined}
            className={`size-6 shrink-0 scroll-mb-24 accent-ink ${outline}`}
          />
          <label htmlFor="letter-consent" className="font-typewriter text-small text-ink">
            {letterForm.consentBefore}
            <a
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className={`scroll-mb-24 underline underline-offset-4 ${outline}`}
            >
              {letterForm.consentLink}
            </a>
          </label>
        </div>
        {errors?.consent && (
          <p id="letter-consent-error" className="mt-1 font-typewriter text-small text-stamp">
            {errors.consent}
          </p>
        )}
      </div>

      {/* The stamp. aria-disabled, not disabled, while sending: a disabled
          button drops keyboard focus. It squashes when pressed (CSS only) and
          stays squashed while sending; with reduced motion it does not move. */}
      <div>
        <button
          type="submit"
          aria-disabled={pending}
          className={`relative flex scroll-mb-24 h-stamp-h w-stamp-w items-center justify-center rounded-sm bg-stamp font-typewriter text-body text-paper shadow-paper transition-press active:scale-90 aria-disabled:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100 motion-reduce:aria-disabled:scale-100 ${outline}`}
        >
          {/* The stamp's perforated edge: decoration only. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-sm border-2 border-dashed border-paper/70"
          />
          <span className="relative flex items-center gap-2">
            {pending ? letterForm.sending : letterForm.send}
            {!pending && <ArrowRight size={20} aria-hidden="true" />}
          </span>
        </button>
      </div>

      {/* Always in the page, so screen readers announce text put into it. */}
      <div role="status">
        {state.status === "success" && (
          <p className="flex items-start gap-2 font-typewriter text-small text-ink">
            <CheckCircle size={20} aria-hidden="true" className="shrink-0" />
            {contactCopy.success}
          </p>
        )}
      </div>

      {alertText && (
        <p role="alert" className="font-typewriter text-small text-stamp">
          {alertText}{" "}
          <a href={`mailto:${site.email}`} className={`underline underline-offset-4 ${outline}`}>
            {site.email}
          </a>
          .
        </p>
      )}
    </form>
  );
}
