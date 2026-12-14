// What to log about a failure: the error's name and code only, e.g.
// "DrizzleQueryError (ECONNREFUSED)". Error messages can repeat the Visitor's
// name, email or Message (Drizzle puts the query parameters in its message),
// and logs must not hold personal data or a password.
export function describeError(error: unknown) {
  if (!(error instanceof Error)) {
    return "unknown error";
  }
  const source = error.cause instanceof Error ? error.cause : error;
  const code = "code" in source ? String(source.code) : "";
  return code ? `${error.name} (${code})` : error.name;
}
