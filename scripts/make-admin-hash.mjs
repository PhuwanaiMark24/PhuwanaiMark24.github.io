// Makes the value for ADMIN_PASSWORD_HASH (ADR-0003). No packages, only Node.
//
// Usage:   node scripts/make-admin-hash.mjs           print the line
//          node scripts/make-admin-hash.mjs --write   save it in .env.local
// It asks for a password twice (nothing is shown while you type). Then it
// either prints one line:  ADMIN_PASSWORD_HASH=scrypt.16384.8.1.<salt>.<hash>
// or, with --write, puts that line in .env.local itself (replacing an old
// ADMIN_PASSWORD_HASH line) and prints nothing secret. Run it in the project
// folder. For Vercel, copy the value from .env.local by hand.
// The line is a secret. Never commit it and never paste it into a chat. The
// password itself is not saved anywhere.
//
// Piped input also works (used by the tests): the first line is the password.
import { randomBytes, scrypt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

// Keep these in step with lib/admin-password.ts (a test checks they agree).
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MIN_LENGTH = 12;
const MAX_LENGTH = 200;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

// Asks on the terminal without echoing what is typed. It reads the keys itself
// (raw mode), one chunk at a time: a typed key, or a whole pasted password.
// Enter ends the answer, Backspace removes the last character, Ctrl+C quits.
function askHidden(prompt) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    let value = "";
    process.stderr.write(prompt);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();

    function finish() {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stderr.write("\n");
      resolve(value);
    }

    function onData(chunk) {
      // An arrow key or another special key arrives as one chunk that starts
      // with ESC. Nothing to add to the password.
      if (chunk.startsWith("\u001b")) {
        return;
      }
      for (const character of chunk) {
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u0003") {
          // Ctrl+C. Raw mode turns off the usual Ctrl+C, so quit by hand.
          stdin.setRawMode(false);
          process.stderr.write("\nCancelled. Nothing was made.\n");
          process.exit(130);
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else if (character >= " ") {
          value += character;
        }
      }
    }

    stdin.on("data", onData);
  });
}

// Puts the line in .env.local, in the folder the script runs from. Any old
// ADMIN_PASSWORD_HASH line is replaced; every other line stays as it was.
function saveInEnvFile(line) {
  if (!existsSync("package.json")) {
    fail("Run this in the project folder (where package.json is). Nothing was saved.");
  }
  const file = ".env.local";
  const old = existsSync(file) ? readFileSync(file, "utf8") : "";
  const eol = old.includes("\r\n") ? "\r\n" : "\n";
  const kept = old
    .split(/\r?\n/)
    .filter((existing) => !existing.startsWith("ADMIN_PASSWORD_HASH="));
  while (kept.length > 0 && kept[kept.length - 1].trim() === "") {
    kept.pop();
  }
  kept.push(line);
  writeFileSync(file, kept.join(eol) + eol);
}

// Reads the first line from piped input.
async function readFirstLine() {
  const rl = createInterface({ input: process.stdin });
  for await (const line of rl) {
    rl.close();
    return line.replace(/\r$/, "");
  }
  return "";
}

async function readPassword() {
  if (!process.stdin.isTTY) {
    return readFirstLine();
  }
  const first = await askHidden("Password: ");
  const second = await askHidden("Same password again: ");
  if (first !== second) {
    fail("The two passwords are not the same. Nothing was made.");
  }
  return first;
}

const password = await readPassword();
if (password.length < MIN_LENGTH) {
  fail(`Use at least ${MIN_LENGTH} characters. Nothing was made.`);
}
if (password.length > MAX_LENGTH) {
  fail(`Use at most ${MAX_LENGTH} characters. Nothing was made.`);
}

const salt = randomBytes(16);
scrypt(password, salt, KEY_LENGTH, { N, r: R, p: P }, (error, key) => {
  if (error) {
    fail("Could not make the hash.");
  }
  const value = [
    "scrypt",
    N,
    R,
    P,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join(".");
  const line = `ADMIN_PASSWORD_HASH=${value}`;
  if (process.argv.includes("--write")) {
    saveInEnvFile(line);
    process.stderr.write(
      "Saved ADMIN_PASSWORD_HASH in .env.local. Restart npm run dev. For Vercel, copy the value from .env.local by hand.\n",
    );
    return;
  }
  process.stdout.write(`${line}\n`);
  process.stderr.write(
    "Copy the line above into .env.local and Vercel. Never commit it.\n",
  );
});
