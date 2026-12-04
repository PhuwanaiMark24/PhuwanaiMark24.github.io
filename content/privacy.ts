// Privacy page content (BRIEF §7.1). The Owner writes the real text and
// replaces every `[[TODO: ...]]` Placeholder. Not legal advice.
// The hint inside each Placeholder lists the facts from BRIEF §7.1 that the
// paragraph must cover; it is not the final wording.

export const privacyIntro =
  "[[TODO: privacy page intro — Owner writes and confirms; not legal advice]]";

export const privacyTopics = [
  {
    title: "What I collect",
    body: "[[TODO: what is collected — name, email, Message, consent, time sent, and a hashed IP kept for at most 1 hour to stop spam]]",
  },
  {
    title: "Why I collect it",
    body: "[[TODO: why — only to reply to the Message the Visitor sent]]",
  },
  {
    title: "Who processes it",
    body: "[[TODO: who processes — Vercel (hosting), Supabase (database, stored in Tokyo, ap-northeast-1), Resend (email notification to the Owner)]]",
  },
  {
    title: "How long I keep it",
    body: "[[TODO: how long — Messages are kept for 12 months, then deleted]]",
  },
  {
    title: "How to see or delete your data",
    body: "[[TODO: access and deletion — email phuwanaimark.work@gmail.com]]",
  },
];
