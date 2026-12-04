# 05: Notify the Owner by email

**What to build:** When a Message is saved, the Owner gets an email with the Visitor's name, email and Message. Pressing Reply in Gmail answers the Visitor directly (reply-to is the Visitor's email). The email is plain text, and nothing the Visitor typed is rendered as HTML. If the email fails to send, the Visitor still sees the success message, because the Message is already saved, and the error is logged for Vercel logs. If saving the Message fails, no email is sent.

This adds the **owner notifier** module (one operation: notify Owner) and step 5 of the Server Action's processing order.

Merges into the v1.1 integration branch, not `main` (see 04).

New package: Resend. Ask the Owner before installing.

Owner steps: create a Resend account with `phuwanaimark.work@gmail.com`, set `RESEND_API_KEY` and `CONTACT_TO_EMAIL` for each Vercel environment.

Spec: Owner notifier, Server Action. BRIEF §7.1 step 4.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Seam A test: a valid send notifies the Owner once, with the same name, email and Message that was saved.
- [ ] Seam A test: when notifying fails, the success message still appears.
- [ ] Seam A test: when saving fails, the notifier is not called.
- [ ] The notifier mock is added to Seam A. No test calls Resend.
- [ ] Logged errors never include secret values.
- [ ] Manual check on the integration branch's Preview: the email arrives at the Owner's inbox, and Reply goes to the Visitor's address.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of the notifier module and why an email failure still counts as success.
