// Headless-browser run of Computer Mode, with real mouse and keyboard input.
//
//   node scripts/playtest-computer.mjs
//
// Part 1 (hand-over): click "Computer Demo", confirm the COMPUTER PLAYING badge, press a key, confirm the badge
//   is gone and the user is in control.
// Part 2 (full demo): click "Computer Demo", let the bot play the whole night, record the outcome and time left,
//   then restart from the End screen and confirm the new night is in user mode.
// Writes screenshots and computer-log.json into docs/computer-mode/. Exits 1 on any page error or failed check.
// Reads state through the DEV-only window.__haunt handle (read-only).
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs", "computer-mode");
mkdirSync(outDir, { recursive: true });
const port = 5183;
const url = `http://localhost:${port}/`;
const vite = spawn(process.execPath, [join(root, "node_modules", "vite", "bin", "vite.js"), "--port", String(port), "--strictPort"], { cwd: root, stdio: "ignore" });
process.on("exit", () => vite.kill());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 100; i++) {
  try {
    if ((await fetch(url)).ok) break;
  } catch { /* not up yet */ }
  await sleep(300);
}

const log = { events: [], checks: [], errors: [], warnings: [], screenshots: [] };
const t0 = Date.now();
const note = (msg, extra = {}) => {
  log.events.push({ wall: Math.round((Date.now() - t0) / 1000), msg, ...extra });
  console.log(msg, Object.keys(extra).length ? JSON.stringify(extra) : "");
};
const check = (name, ok, extra = {}) => {
  log.checks.push({ name, ok, ...extra });
  console.log(ok ? "PASS" : "FAIL", name, Object.keys(extra).length ? JSON.stringify(extra) : "");
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});
log.browser = browser.version();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("console", (m) => {
  if (m.type() === "error") log.errors.push(`error: ${m.text()}`);
  else if (m.type() === "warning") log.warnings.push(m.text());
});
page.on("pageerror", (e) => log.errors.push(`pageerror: ${e.message}`));

const shot = async (name) => {
  await page.screenshot({ path: join(outDir, `${name}.png`) });
  log.screenshots.push(`${name}.png`);
};
const active = (key) => page.waitForFunction((k) => window.__haunt?.scene.getScenes(true).some((s) => s.scene.key === k), key, { timeout: 30000 });
const mansion = () =>
  page.evaluate(() => {
    const m = window.__haunt.scene.getScene("Mansion");
    return { computer: m.computer, badge: !!m.badge, now: m.now, timeLeft: m.timer.timeLeft, ecto: m.ghost.ectoplasm, possessed: m.ghost.possessed, gone: m.actors.filter((a) => a.agent.core.gone).length };
  });
/** Click a game-space point with the real mouse (canvas is 1092x740 scaled to fit). */
const clickGame = async (p) => {
  const r = await page.evaluate(() => {
    const b = document.querySelector("canvas").getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  });
  await page.mouse.click(r.x + (p.x / 1092) * r.w, r.y + (p.y / 740) * r.h);
};
// Title button centres (src/game/title.ts, TITLE_BUTTONS): demo is the right-hand button.
const DEMO_BUTTON = { x: 546 + 14 + 105, y: 392 + 22 };

async function toTitle() {
  await page.goto(url);
  await active("Title");
  await sleep(400);
}

// Part 1: hand-over
await toTitle();
await shot("1-title");
await clickGame(DEMO_BUTTON);
await active("Mansion");
await sleep(4000);
let s = await mansion();
check("demo started from the Computer Demo button with the badge showing", s.computer === true && s.badge === true, s);
check("bot is acting (ectoplasm spent or possessing)", s.ecto < 100 || s.possessed !== null, { ecto: s.ecto, possessed: s.possessed });
await shot("2-demo-badge");
await page.keyboard.press("x");
await sleep(300);
s = await mansion();
check("a keypress hands control to the user and removes the badge", s.computer === false && s.badge === false, s);
await shot("3-after-keypress");
// Mouse hand-over
await toTitle();
await clickGame(DEMO_BUTTON);
await active("Mansion");
await sleep(2500);
await clickGame({ x: 700, y: 120 });
await sleep(300);
s = await mansion();
check("a click also hands control to the user", s.computer === false && s.badge === false, s);
// Keyboard start (C) then Enter as the next press
await toTitle();
await page.keyboard.press("c");
await active("Mansion");
await sleep(1500);
s = await mansion();
check("key C starts the demo and that press does not hand over", s.computer === true && s.badge === true, s);
// Play button gives user mode
await toTitle();
await clickGame({ x: 546 - 14 - 105, y: 414 });
await active("Mansion");
await sleep(500);
s = await mansion();
check("Play starts in user mode with no badge", s.computer === false && s.badge === false, s);
await toTitle();
await page.keyboard.press("Enter");
await active("Mansion");
s = await mansion();
check("Enter starts in user mode", s.computer === false && s.badge === false, s);

// Part 2: full demo
await toTitle();
await clickGame(DEMO_BUTTON);
await active("Mansion");
note("full demo started");
let last = null;
let shotMid = false;
const deadline = Date.now() + 8 * 60 * 1000;
while (Date.now() < deadline) {
  const on = await page.evaluate(() => window.__haunt.scene.getScenes(true).map((x) => x.scene.key));
  if (on.includes("End")) break;
  last = await mansion().catch(() => last);
  if (last && !shotMid && last.timeLeft < 200) {
    shotMid = true;
    await shot("4-mid-night");
  }
  await sleep(250);
}
await active("End");
const outcome = await page.evaluate(() => window.__haunt.scene.getScene("End").outcome);
note("demo ended", { outcome, lastSample: last });
await shot("5-end");
check("computer wins the demo", outcome === "win");
check("demo kept the badge to the end (no hand-over)", last?.computer === true && last?.badge === true, { last });
check("time left at the end is about a minute or more", (last?.timeLeft ?? 0) >= 45, { timeLeft: last?.timeLeft });
log.timeLeftAtWin = last?.timeLeft;
await page.keyboard.press("Enter");
await active("Mansion");
await sleep(500);
s = await mansion();
check("restart after a demo starts a user-mode night", s.computer === false && s.badge === false, s);
await shot("6-restart-user-mode");

log.pageErrors = log.errors;
check("no page errors or console errors (WebGL driver warnings from software GL are logged separately)", log.errors.length === 0, { errors: log.errors });
writeFileSync(join(outDir, "computer-log.json"), JSON.stringify(log, null, 2));
await browser.close();
vite.kill();
process.exit(log.checks.every((c) => c.ok) ? 0 : 1);
