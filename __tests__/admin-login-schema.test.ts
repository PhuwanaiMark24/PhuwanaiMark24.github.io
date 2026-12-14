import { describe, expect, it } from "vitest";
import {
  ADMIN_LOGIN_ERROR,
  MAX_PASSWORD_LENGTH,
  adminLoginSchema,
} from "@/lib/admin-login-schema";

// The error messages of a failed check, as a list.
function messages(input: unknown) {
  const result = adminLoginSchema.safeParse(input);
  return result.success ? null : result.error.issues.map((i) => i.message);
}

describe("admin login schema", () => {
  it("accepts a normal password", () => {
    expect(adminLoginSchema.safeParse({ password: "a long password" }).success).toBe(true);
  });

  it("accepts the longest allowed password", () => {
    const password = "x".repeat(MAX_PASSWORD_LENGTH);
    expect(adminLoginSchema.safeParse({ password }).success).toBe(true);
  });

  it("keeps spaces in the password", () => {
    const result = adminLoginSchema.parse({ password: "  spaced out  " });
    expect(result.password).toBe("  spaced out  ");
  });

  it("gives the same message for empty, too long, missing and wrong type", () => {
    const cases: unknown[] = [
      { password: "" },
      { password: "x".repeat(MAX_PASSWORD_LENGTH + 1) },
      {},
      { password: 12345 },
      { password: null },
    ];
    for (const input of cases) {
      expect(messages(input)).toEqual([ADMIN_LOGIN_ERROR]);
    }
  });
});
