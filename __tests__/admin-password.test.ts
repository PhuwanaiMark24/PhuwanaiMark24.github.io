// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { verifyPassword } from "@/lib/admin-password";

// Runs the real script, the same way the Owner does, with the password piped
// in. This keeps the script and verifyPassword in step: if one changes without
// the other, these tests fail.
const SCRIPT = path.resolve(process.cwd(), "scripts/make-admin-hash.mjs");

function makeHash(password: string) {
  const output = execFileSync(process.execPath, [SCRIPT], {
    input: `${password}\n`,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "ignore"],
  });
  const prefix = "ADMIN_PASSWORD_HASH=";
  expect(output.startsWith(prefix)).toBe(true);
  return output.slice(prefix.length).trim();
}

const PASSWORD = "correct horse battery staple";
const HASH = makeHash(PASSWORD);

describe("admin password check", () => {
  it("accepts the right password", async () => {
    expect(await verifyPassword(PASSWORD, HASH)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    expect(await verifyPassword("correct horse battery stapler", HASH)).toBe(false);
    expect(await verifyPassword(PASSWORD.toUpperCase(), HASH)).toBe(false);
  });

  it("rejects an empty and an over-long password", async () => {
    expect(await verifyPassword("", HASH)).toBe(false);
    expect(await verifyPassword("x".repeat(201), HASH)).toBe(false);
  });

  it("rejects everything when the stored value is missing or broken", async () => {
    const [kind, n, r, p, salt, hash] = HASH.split(".");
    const broken = [
      undefined,
      "",
      "garbage",
      "scrypt.1.2.3",
      `bcrypt.${n}.${r}.${p}.${salt}.${hash}`,
      `scrypt.abc.${r}.${p}.${salt}.${hash}`,
      `scrypt.1000.${r}.${p}.${salt}.${hash}`,
      `scrypt.99999999.${r}.${p}.${salt}.${hash}`,
      `scrypt.${n}.${r}.0.${salt}.${hash}`,
      `scrypt.${n}.99.${p}.${salt}.${hash}`,
      `${kind}.${n}.${r}.${p}.${salt}.`,
      `${kind}.${n}.${r}.${p}..${hash}`,
    ];
    for (const stored of broken) {
      expect(await verifyPassword(PASSWORD, stored)).toBe(false);
    }
  });

  it("rejects the right password against a different hash", async () => {
    const other = makeHash("another password entirely");
    expect(await verifyPassword(PASSWORD, other)).toBe(false);
  });

  it("makes a different value every time (random salt)", () => {
    expect(makeHash(PASSWORD)).not.toBe(HASH);
  });

  it("makes a value that is safe in a .env file", () => {
    expect(HASH).not.toContain("$");
    expect(HASH).not.toMatch(/\s/);
    expect(HASH).not.toContain(PASSWORD);
    expect(HASH.split(".")).toHaveLength(6);
  });

  it("refuses to make a hash for a short password", () => {
    expect(() => makeHash("short")).toThrow();
  });
});

describe("the --write mode of the hash script", () => {
  it("saves the line in .env.local, keeps the other lines, and prints no secret", async () => {
    const folder = mkdtempSync(path.join(os.tmpdir(), "hash-write-"));
    writeFileSync(path.join(folder, "package.json"), "{}");
    writeFileSync(
      path.join(folder, ".env.local"),
      "DATABASE_URL=keep-1\nADMIN_PASSWORD_HASH=old-value\nSESSION_SECRET=keep-2",
    );
    const output = execFileSync(process.execPath, [SCRIPT, "--write"], {
      cwd: folder,
      input: `${PASSWORD}\n`,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });
    expect(output).toBe("");
    const lines = readFileSync(path.join(folder, ".env.local"), "utf8")
      .split("\n")
      .filter((line) => line !== "");
    expect(lines).toHaveLength(3);
    expect(lines).toContain("DATABASE_URL=keep-1");
    expect(lines).toContain("SESSION_SECRET=keep-2");
    const saved = lines.find((line) => line.startsWith("ADMIN_PASSWORD_HASH="));
    expect(saved).toBeDefined();
    expect(saved).not.toContain("old-value");
    expect(await verifyPassword(PASSWORD, saved!.slice("ADMIN_PASSWORD_HASH=".length))).toBe(true);
  });
});
