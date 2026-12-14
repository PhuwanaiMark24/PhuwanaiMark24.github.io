// Makes the value for ADMIN_PASSWORD_HASH (ADR-0003). No packages, only Node.
//
// Usage:   node scripts/make-admin-hash.mjs
// It asks for a password twice (nothing is shown while you type), then prints
// one line:  ADMIN_PASSWORD_HASH=scrypt.16384.8.1.<salt>.<hash>
// Put that line in .env.local and in Vercel (every environment). It is a
// secret. Never commit it and never paste it into a chat. The password itself
// is not saved anywhere.
//
// Piped input also works (used by the tests): the first line is the password.
import { randomBytes, scrypt } from "node:crypto";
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
  process.stdout.write(`ADMIN_PASSWORD_HASH=${value}\n`);
  process.stderr.write(
    "Copy the line above into .env.local and Vercel. Never commit it.\n",
  );
});
