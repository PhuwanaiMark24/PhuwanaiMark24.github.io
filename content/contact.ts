// Contact form result texts (BRIEF §7.1). The Owner writes the final wording;
// a `[[TODO: ...]]` Placeholder marks text not supplied yet.
export const contactCopy = {
  success:
    "Thanks — your message was sent. I'll reply by email.",
  // Followed by a mailto link to the Owner's email.
  failed: "Something went wrong. Please email me directly at",
  // More than 3 sends from one IP in an hour. Followed by a mailto link.
  rateLimited:
    "[[TODO: rate-limit message — draft: \"Too many messages. Please try again later or email me directly.\"]]",
};
