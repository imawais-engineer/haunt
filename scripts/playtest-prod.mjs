// Black-box playtest of a PRODUCTION build (or the live site), in headless Chromium.
//
//   node scripts/playtest-prod.mjs [win|lose] [url]
//   npm run playtest:prod -- lose https://imawais-engineer.github.io/haunt/
//
// Default URL: http://localhost:4173/haunt/ (`npm run build && npx vite preview --port 4173`).
//
// LIMITATION: production builds do not expose window.__haunt, so this script cannot
// read game state. It only uses real mouse/keyboard input, screenshots, coarse
// screenshot color signatures, wall-clock timing, page errors, console errors and
// failed network requests. "The night started/ended" is inferred from visual change
// and from the 300 s night length, not read from the game. It shows that the build
// loads, runs a full night without errors and restarts. It cannot prove who won or
// that scoring is right, and the win strategy is blind (cycle objects, scare, release).
// An end before ~295 s means every investigator fled (a win); an end at ~300 s is dawn,
// which can be either outcome. Look at <mode>-4-end.png to read the result.
//
// Output: docs/day7-playtest/<mode>-*.png and <mode>-log.json. Exit 0 on success.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// Layout and balance numbers are read from the game source so a layout change cannot silently
// break the click coordinates. Fails loudly if a pattern is not found.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel) => readFileSync(join(root, rel), "utf8");
/** Number of `key: <n>` inside the `export const <name> = { ... }` block of a source file. */
function constNum(rel, name, key) {
  const block = readSrc(rel).match(new RegExp(`export const ${name}\\s*=\\s*\\{([\\s\\S]*?)\\n\\}`));
  const m = block?.[1].match(new RegExp(`(?:^|[\\s,{])${key}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)\\s*[,}\\n]`));
  if (!m) throw new Error(`playtest-prod: cannot find ${name}.${key} in ${rel}; update the parser in scripts/playtest-prod.mjs`);
  return Number(m[1]);
}
const PRES = "src/game/presentation.ts";
const BAL = "src/core/balance.ts";
// CANVAS in presentation.ts is `{ width: MANSION.width + SIDE_PANEL.width, height: MANSION.height + HUD_HEIGHT }`.
// Check that shape still holds, then evaluate it from the parsed parts.
if (!/export const CANVAS\s*=\s*\{\s*width:\s*MANSION\.width\s*\+\s*SIDE_PANEL\.width,\s*height:\s*MANSION\.height\s*\+\s*HUD_HEIGHT\s*\}/.test(readSrc(PRES)))
  throw new Error(`playtest-prod: the CANVAS definition in ${PRES} changed shape; update the parser in scripts/playtest-prod.mjs`);
const hudHeight = readSrc(PRES).match(/export const HUD_HEIGHT\s*=\s*(\d+)/);
if (!hudHeight) throw new Error(`playtest-prod: cannot find HUD_HEIGHT in ${PRES}`);
const MANSION_W = constNum(BAL, "MANSION", "width");
const MANSION_H = constNum(BAL, "MANSION", "height");
const CANVAS = { width: MANSION_W + constNum(PRES, "SIDE_PANEL", "width"), height: MANSION_H + Number(hudHeight[1]) };
const NIGHT_SECONDS = constNum(BAL, "NIGHT", "durationSeconds");
const objBlock = readSrc(BAL).match(/export const OBJECT_POSITIONS\s*=\s*\{([\s\S]*?)\n\}/);
const OBJECTS = [...(objBlock?.[1] ?? "").matchAll(/(\w+)\s*:\s*\{\s*x:\s*(-?\d+)\s*,\s*y:\s*(-?\d+)\s*\}/g)].map((m) => ({ x: Number(m[2]), y: Number(m[3]) }));
if (OBJECTS.length === 0) throw new Error(`playtest-prod: cannot find OBJECT_POSITIONS in ${BAL}`);
// HUD button strip (Mute, Scare, Release), right-aligned in the HUD row: see hudButtonRects() in src/game/layout.ts.
const hud = (k) => constNum(PRES, "HUD", k);
const HUD_STRIP = (() => {
  const w = 2 * hud("buttonWidth") + hud("muteButtonWidth") + 2 * hud("buttonGap");
  const x1 = CANVAS.width - hud("pad");
  return { x0: x1 - w, x1, y0: MANSION_H + hud("rowButtons"), y1: MANSION_H + hud("rowButtons") + hud("buttonHeight") };
})();

const mode = process.argv[2] ?? "win";
if (!["win", "lose"].includes(mode)) throw new Error("usage: node scripts/playtest-prod.mjs [win|lose] [url]");
const url = process.argv[3] ?? "http://localhost:4173/haunt/";
const outDir = join(root, "docs", "day7-playtest");
mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = { mode, url, events: [], signatures: [], errors: [], warnings: [], failedRequests: [], badResponses: [], screenshots: [] };
let t0 = Date.now();
const wall = () => Math.round((Date.now() - t0) / 1000);
const note = (msg, extra = {}) => {
  log.events.push({ wall: wall(), msg, ...extra });
  console.log(`[${mode}] ${wall()}s ${msg}`, Object.keys(extra).length ? JSON.stringify(extra) : "");
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});
log.browser = browser.version();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("console", (m) => {
  // Warnings (e.g. SwiftShader "GPU stall due to ReadPixels") are recorded but do not fail the run.
  if (m.type() === "error") log.errors.push(`error: ${m.text()}`);
  else if (m.type() === "warning") log.warnings.push(m.text());
});
page.on("pageerror", (e) => log.errors.push(`pageerror: ${e.message}`));
page.on("requestfailed", (r) => log.failedRequests.push(`${r.url()} ${r.failure()?.errorText}`));
page.on("response", (r) => {
  if (r.status() >= 400) log.badResponses.push(`${r.status()} ${r.url()}`);
});

const shot = async (name) => {
  const file = `${mode}-${name}.png`;
  await page.screenshot({ path: join(outDir, file) });
  log.screenshots.push(file);
};

/** Coarse 8x6 RGB signature of the page screenshot (or a clip of it), computed in the page. */
async function signature(clip) {
  const b64 = (await page.screenshot(clip ? { clip } : {})).toString("base64");
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const c = new OffscreenCanvas(8, 6);
    const ctx = c.getContext("2d");
    ctx.drawImage(bmp, 0, 0, 8, 6);
    return Array.from(ctx.getImageData(0, 0, 8, 6).data).filter((_, i) => i % 4 !== 3);
  }, b64);
}
const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
const round1 = (n) => Math.round(n * 10) / 10;

async function canvasRect() {
  return page.evaluate(() => {
    const r = document.querySelector("canvas")?.getBoundingClientRect();
    return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
  });
}
/** Click a point in the game space (CANVAS, parsed from src/game/presentation.ts) with the real mouse. */
async function clickGame(p) {
  const r = await canvasRect();
  await page.mouse.click(r.x + (p.x / CANVAS.width) * r.w, r.y + (p.y / CANVAS.height) * r.h);
}

const resp = await page.goto(url, { waitUntil: "load" });
note("page loaded", { status: resp?.status() });
await page.waitForSelector("canvas", { timeout: 30000 });
await sleep(2500);
t0 = Date.now();
const titleSig = await signature();
await shot("1-title");
const canvas = await canvasRect();
note("title rendered", { canvas, gameCanvas: CANVAS, nightSeconds: NIGHT_SECONDS, objects: OBJECTS.length });

await page.mouse.click(640, 400);
await sleep(3000);
const nightSig = await signature();
const startDiff = diff(titleSig, nightSig);
note("clicked title", { diff: round1(startDiff) });
const nightStart = Date.now();

const nightMs = NIGHT_SECONDS * 1000;
// End-screen detection: the HUD button strip (Mute / Scare / Release, HUD_STRIP above) is static during the night and absent on the End screen.
// Scare flashes and camera shake are brief, so two consecutive large changes in that
// strip mean "End screen is up". Input stops there, because the End screen restarts
// on any click, Enter, R or Esc.
const END_DIFF = 12;
const hudClip = (() => {
  const g = (x, y) => ({ x: canvas.x + (x / CANVAS.width) * canvas.w, y: canvas.y + (y / CANVAS.height) * canvas.h });
  const a = g(HUD_STRIP.x0, HUD_STRIP.y0);
  const b = g(HUD_STRIP.x1, HUD_STRIP.y1);
  return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
})();
const hudNight = await signature(hudClip);
let hits = 0;
const wallLimitMs = nightMs + 60000;
let midShot = false;
let lastSigAt = 0;
let step = 0;
let endSig = null;
let endSeenAt = null;

while (Date.now() - nightStart < wallLimitMs) {
  const elapsed = Date.now() - nightStart;
  const d = diff(hudNight, await signature(hudClip));
  if (elapsed - lastSigAt >= 30000) {
    lastSigAt = elapsed;
    log.signatures.push({ at: Math.round(elapsed / 1000), hudDiff: round1(d) });
  }
  hits = d > END_DIFF ? hits + 1 : 0;
  if (hits >= 2) {
    endSeenAt = Math.round(elapsed / 1000);
    break;
  }
  if (d > END_DIFF) {
    await sleep(300);
    continue;
  }
  if (!midShot && elapsed >= nightMs / 2) {
    midShot = true;
    await shot("2-mid-night");
    note("mid-night screenshot");
  }
  if (mode === "win") {
    // Blind strategy: hop to the next object, scare a few times, release every third hop.
    const o = OBJECTS[step++ % OBJECTS.length];
    await clickGame(o);
    await sleep(400);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Space");
      await sleep(350);
    }
    if (step % 3 === 0) await page.keyboard.press("r");
  } else {
    await sleep(1000);
  }
}
await sleep(1500);
await shot("4-end");
endSig = await signature();
const endDiff = diff(nightSig, endSig);
note("end screen", { detected: endSeenAt !== null, endSeenAtSeconds: endSeenAt, earlyEnd: endSeenAt !== null && endSeenAt < NIGHT_SECONDS - 5, diffFromNightStart: round1(endDiff) });

// Restart with a real key press (any of Enter/R/Esc/click restarts either End screen).
await page.keyboard.press(mode === "win" ? "Enter" : "r");
await sleep(3500);
await shot("5-restart");
const restartSig = await signature();
const restartDiff = diff(endSig, restartSig);
const restartHudDiff = diff(hudNight, await signature(hudClip));
note("restart attempted", { diffFromEnd: round1(restartDiff), hudDiffFromNight: round1(restartHudDiff) });

log.result = {
  titleRendered: !!canvas && titleSig.some((v) => v > 20),
  startChangedScreen: startDiff > 3,
  endScreenDetected: endSeenAt !== null,
  endSeenAtSeconds: endSeenAt,
  restartChangedScreen: restartDiff > END_DIFF,
  restartHudBack: restartHudDiff < END_DIFF,
  wallSeconds: wall(),
};
log.result.clean = log.errors.length === 0 && log.failedRequests.length === 0 && log.badResponses.length === 0;
writeFileSync(join(outDir, `${mode}-log.json`), JSON.stringify(log, null, 1) + "\n");
await browser.close();
console.log(`[${mode}] result`, JSON.stringify(log.result));
if (!log.result.clean) console.log(`[${mode}] problems`, JSON.stringify({ errors: log.errors, failed: log.failedRequests, bad: log.badResponses }));
const r = log.result;
process.exit(r.clean && r.titleRendered && r.startChangedScreen && r.endScreenDetected && r.restartChangedScreen && r.restartHudBack ? 0 : 1);
