// 1280x720 screenshots and checks for the graphics pass: effects visible, labels legible,
// scene.children constant over 10 s, and readPixels counts with and without screenshots.
//   node scripts/final-touches-shots.mjs
// Writes docs/final-touches/*.png (new files only) and prints a JSON summary.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs", "final-touches");
mkdirSync(outDir, { recursive: true });
const port = 5192;
const url = `http://localhost:${port}/`;
const vite = spawn(process.execPath, [join(root, "node_modules", "vite", "bin", "vite.js"), "--port", String(port), "--strictPort"], { cwd: root, stdio: "ignore" });
process.on("exit", () => vite.kill());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; ; i++) {
  try {
    if ((await fetch(url)).ok) break;
  } catch {
    /* not up yet */
  }
  if (i > 100) throw new Error("vite did not start");
  await sleep(300);
}
const browser = await chromium.launch({ headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
let stallWarnings = 0;
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
  if (/ReadPixels/i.test(m.text())) {
    stallWarnings++;
    if (process.env.SHOW_WARN) console.error("WARN", m.location().url, m.location().lineNumber);
  }
});
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() => {
  window.__rp = 0;
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const o = C.prototype.readPixels;
    C.prototype.readPixels = function (...a) {
      window.__rp++;
      return o.apply(this, a);
    };
  }
});
const stages = {};
await page.goto(url);
await page.waitForFunction(() => window.__haunt?.scene.getScenes(true).some((s) => s.scene.key === "Title"), null, { timeout: 30000 });
await sleep(1000);
stages.afterTitle = stallWarnings;
await page.mouse.click(640, 400);
await page.waitForFunction(() => window.__haunt.scene.getScenes(true).some((s) => s.scene.key === "Mansion"), null, { timeout: 15000 });
await sleep(1500);
stages.afterMansionStart = stallWarnings;

// Phase 1: no screenshots. Count readPixels and scene.children over 10 s.
const children0 = await page.evaluate(() => window.__haunt.scene.getScene("Mansion").children.length);
const rp0 = await page.evaluate(() => window.__rp);
await sleep(10000);
const children1 = await page.evaluate(() => window.__haunt.scene.getScene("Mansion").children.length);
const rpNoShot = (await page.evaluate(() => window.__rp)) - rp0;
const warnNoShot = stallWarnings;

await page.screenshot({ path: join(outDir, "idle-1280x720.png") });

// Scare: put the ghost on the chandelier, possess, scare, shoot while wisps are alive.
await page.evaluate(() => {
  const m = window.__haunt.scene.getScene("Mansion");
  m.ghost = { ...m.ghost, pos: { x: 600, y: 240 }, ectoplasm: 100 };
});
await page.keyboard.press("e");
await sleep(150);
await page.keyboard.press("Space");
await sleep(350);
await page.screenshot({ path: join(outDir, "scare-1280x720.png") });
await sleep(8000);
await page.screenshot({ path: join(outDir, "later-1280x720.png") });
const children2 = await page.evaluate(() => window.__haunt.scene.getScene("Mansion").children.length);
const wisps = await page.evaluate(() => window.__haunt.scene.getScene("Mansion").wisps.wisps.length);
const rpWithShot = await page.evaluate(() => window.__rp);
await browser.close();
vite.kill();
console.log(JSON.stringify({ children: [children0, children1, children2], wispPool: wisps, readPixelsNoScreenshot: rpNoShot, stallWarningStages: stages, stallWarningsNoScreenshot: warnNoShot, readPixelsTotalWithScreenshots: rpWithShot, stallWarningsTotal: stallWarnings, errors }, null, 2));
