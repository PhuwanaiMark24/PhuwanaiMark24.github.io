// Opens the story page in a real browser (Edge or Chrome, headless), opens the
// door, scrolls through scene 4, then leaves the page by the "skip the tour"
// link (that unmounts every scene). Fails if the browser console shows any
// error or the page throws. No packages: it talks to the browser over the
// Chrome DevTools Protocol with Node's built-in WebSocket and fetch.
//
// Usage (the site must already be running):
//   node scripts/check-browser.mjs http://localhost:3100   after `next start`
//   node scripts/check-browser.mjs http://localhost:3000   against `next dev`
// Dev is checked on purpose: React Strict Mode runs effects twice there, and
// the Next error overlay only exists there. `BROWSER_PATH` overrides the
// browser. Exit code 1 means a problem was found.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const baseUrl = (process.argv[2] ?? "http://localhost:3100").replace(/\/$/, "");
const debugPort = 9333;
const candidates = [
  process.env.BROWSER_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const browserPath = candidates.find((path) => existsSync(path));
if (!browserPath) {
  console.error("::error::No Chrome or Edge found. Set BROWSER_PATH.");
  process.exit(1);
}

const profile = mkdtempSync(join(tmpdir(), "check-browser-"));
const browser = spawn(
  browserPath,
  [
    "--headless=new",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    "--window-size=1280,720",
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const problems = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function finish(code) {
  browser.kill();
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // The browser may still hold a file. A temp folder is fine to leave.
  }
  process.exit(code);
}

async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = pages.find((item) => item.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // The browser is still starting.
    }
    await sleep(250);
  }
  throw new Error("The browser did not start.");
}

const socket = new WebSocket(await connect());
await new Promise((resolve) => socket.addEventListener("open", resolve));
let nextId = 1;
const waiting = new Map();
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    waiting.get(message.id)(message);
    waiting.delete(message.id);
    return;
  }
  if (message.method === "Runtime.exceptionThrown") {
    const detail = message.params.exceptionDetails;
    problems.push(`page error: ${detail.exception?.description ?? detail.text}`);
  } else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
    const text = message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" ");
    problems.push(`console.error: ${text}`);
  } else if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
    // Failed loads (404s) are reported here, not as console.error.
    problems.push(`log error: ${message.params.entry.text} ${message.params.entry.url ?? ""}`);
  }
});
function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => waiting.set(id, resolve));
}
async function run(expression) {
  const reply = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (reply.result.exceptionDetails) {
    throw new Error(reply.result.exceptionDetails.exception?.description ?? "evaluate failed");
  }
  return reply.result.result.value;
}

await send("Runtime.enable");
await send("Log.enable");
await send("Page.enable");
await send("Page.navigate", { url: `${baseUrl}/` });
await sleep(4000);

const page = {
  // The page is locked until the door is open: press its button.
  openDoor: `(() => {
    const button = document.querySelector("#scene-0 button");
    if (button) button.click();
    return Boolean(button);
  })()`,
  // Scroll through the whole of scene 4 in steps, waiting for scrub to catch up.
  scrollScene4: `(async () => {
    const track = document.querySelector("[data-board-track]");
    if (!track) return "no [data-board-track]: reduced motion, or the scene is missing";
    const top = track.getBoundingClientRect().top + window.scrollY;
    const end = top + track.offsetHeight;
    for (let y = top - 400; y <= end; y += 120) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return "scrolled";
  })()`,
  // The Next dev error overlay lives in a shadow root inside <nextjs-portal>.
  overlay: `(() => {
    const portal = document.querySelector("nextjs-portal");
    const text = portal?.shadowRoot?.textContent ?? "";
    return /Runtime|Unhandled|Error/.test(text) ? text.slice(0, 300) : "";
  })()`,
  // Scene 4's certificate button: reachable by keyboard, opens a modal dialog
  // with the photo, Esc closes it, focus comes back, the scroll lock is undone.
  focusCertificateButton: `(() => {
    const button = [...document.querySelectorAll("#scene-4 button")].find((item) =>
      /original certificate/i.test(item.textContent),
    );
    if (!button) return "no certificate button in #scene-4";
    button.focus();
    return document.activeElement === button ? "" : "the certificate button cannot take focus (hidden?)";
  })()`,
  certificateState: `(() => {
    const dialog = document.querySelector("#scene-4 dialog");
    const image = dialog?.querySelector("img");
    return {
      open: Boolean(dialog?.open),
      loaded: Boolean(image && image.complete && image.naturalWidth === 1490),
      overflow: document.documentElement.style.overflow,
      focusIsButton: /original certificate/i.test(document.activeElement?.textContent ?? ""),
      focusInDialog: Boolean(dialog?.contains(document.activeElement)),
    };
  })()`,
  leave: `(() => {
    const link = document.querySelector('a[href="/skip"]');
    if (link) link.click();
    return Boolean(link);
  })()`,
};

console.log(`Checking ${baseUrl} in ${browserPath}`);
if (!(await run(page.openDoor))) problems.push("no button in #scene-0: cannot open the door");
await sleep(5000); // The wake-up and the door.
console.log("scene 4:", await run(page.scrollScene4));
await sleep(1500);
// Scene 4's certificate dialog, with the keyboard only.
async function press(key, code, keyCode) {
  for (const type of ["keyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", {
      type,
      key,
      code,
      windowsVirtualKeyCode: keyCode,
      text: key === "Enter" ? String.fromCharCode(13) : undefined,
    });
  }
}
await sleep(1200); // The story card appears at the end of the scene.
const noButton = await run(page.focusCertificateButton);
if (noButton) {
  problems.push(noButton);
} else {
  await press("Enter", "Enter", 13);
  await sleep(800);
  let state = await run(page.certificateState);
  if (!state.open) problems.push("certificate dialog did not open with Enter");
  if (!state.loaded) problems.push("certificate image did not load at 1490 px wide");
  if (state.overflow !== "hidden") problems.push("page scroll is not locked while the dialog is open");
  if (!state.focusInDialog) problems.push("focus is not inside the open certificate dialog");
  await press("Escape", "Escape", 27);
  await sleep(500);
  state = await run(page.certificateState);
  if (state.open) problems.push("Esc did not close the certificate dialog");
  if (state.overflow === "hidden") problems.push("page scroll stayed locked after the dialog closed");
  if (!state.focusIsButton) problems.push("focus did not return to the certificate button");
  console.log("certificate dialog: opened with Enter, closed with Esc, focus returned");
}
const overlay = await run(page.overlay);
if (overlay) problems.push(`Next error overlay: ${overlay}`);
if (!(await run(page.leave))) problems.push('no link to "/skip": cannot leave the story');
await sleep(2500); // Leaving unmounts every scene: their cleanups run here.
const overlayAfter = await run(page.overlay);
if (overlayAfter) problems.push(`Next error overlay after leaving: ${overlayAfter}`);

if (problems.length > 0) {
  for (const problem of [...new Set(problems)]) console.error(`::error::${problem}`);
  await finish(1);
}
console.log("Browser check passed: 0 console errors, 0 page errors.");
await finish(0);
