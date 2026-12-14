// Words on the /admin pages. No colon and no pipe in the words of the site.
export const adminCopy = {
  loginTitle: "Admin login",
  loginIntro: "This page is only for the site owner.",
  passwordLabel: "Password",
  submit: "Log in",
  checking: "Checking…",
  // More than 5 wrong tries from one IP in an hour (lib/admin-rate-limit.ts).
  rateLimited: "Too many wrong tries. Please wait an hour and try again.",
  // A missing setting or a database problem. Says nothing about which.
  failed: "The login is not available right now. Please try again later.",
  // The signed-in pages.
  homeTitle: "Admin",
  homeIntro: "Messages from the Contact form will be listed here soon.",
  headerLabel: "Signed in as the site owner",
  logout: "Log out",
};
