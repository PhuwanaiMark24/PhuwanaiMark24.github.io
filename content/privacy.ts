// Privacy page content (BRIEF §7.1). The Owner writes the real text and
// replaces every `[[TODO: ...]]` Placeholder. Not legal advice.
// The hint inside each Placeholder lists the facts from BRIEF §7.1 that the
// paragraph must cover; it is not the final wording.

export const privacyIntro =
  "This page explains what personal information is collected when you submit the contact form on this website, how it is used, and how you can request access to or deletion of your data.";

export const privacyTopics = [
  {
    title: "What I collect",
    body: "When you submit the contact form, I collect your name, email address, message, your consent confirmation, and the timestamp of your submission. To prevent spam, the server hashes your IP address using a one-way hash and stores only the hash—I do not store your raw IP address in my database.",
  },
  {
    title: "Why I collect it",
    body: "I use your contact details solely to read and reply to the message you sent. I do not use your information for marketing or sell it to third parties. The temporary IP hash is used only for rate limiting and spam prevention.",
  },
  {
    title: "Who processes it",
    body: "This website relies on three third-party service providers to handle form submissions: Vercel (website hosting, which may keep standard server request logs), Supabase (PostgreSQL database hosted in Tokyo, ap-northeast-1), and Resend (delivering email notifications of your message to me).",
  },
  {
    title: "How long I keep it",
    body: "Contact form messages are kept for up to 12 months and then automatically deleted. Temporary IP hashes expire after 1 hour for rate limiting and are purged automatically on a scheduled cleanup.",
  },
  {
    title: "How to see or delete your data",
    body: "To request a copy of the data you submitted or ask for it to be deleted earlier, please email me at phuwanaimark.work@gmail.com.",
  },
];
