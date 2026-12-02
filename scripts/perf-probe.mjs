// Frame-time and readback probe in headless Chromium against the Vite dev server.
//
//   node scripts/perf-probe.mjs --label before [--seconds 20]
//
// Starts Play with a real click, samples requestAnimationFrame deltas in the Mansion,
// and counts readPixels / toDataURL / toBlob calls made by the page (no screenshots are
// taken during the sample window). Writes docs/final-touches/perf-<label>.json.

import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const label = arg("label", "run");
if (!/^[\w-]+$/.test(label)) throw new Error("label must be alphanumeric, dash or underscore");
const seconds = Number(arg("seconds", "20"));
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs", "final-touches");
mkdirSync(outDir, { recursive: true });
const port = 5191;
const url = `http://localhost:${port}/`;

const vite = spawn(process.execPath, [join(root, "node_modules", "vite", "bin", "vite.js"), "--port", String(port), "--strictPort"], {
  cwd: root,
  stdio: "ignore",
});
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

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`error: ${m.text()}`);
});
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

await page.addInitScript(() => {
  const counts = { readPixels: 0, toDataURL: 0, toBlob: 0 };
  window.__readbacks = counts;
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const orig = C.prototype.readPixels;
    C.prototype.readPixels = function (...a) {
      counts.readPixels++;
      return orig.apply(this, a);
    };
  }
  const d = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (...a) {
    counts.toDataURL++;
    return d.apply(this, a);
  };
  const b = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (...a) {
    counts.toBlob++;
    return b.apply(this, a);
  };
});

await page.goto(url);
await page.waitForFunction(() => window.__haunt?.scene.getScenes(true).some((s) => s.scene.key === "Title"), null, { timeout: 30000 });
await sleep(1000);
await page.mouse.click(640, 400);
await page.waitForFunction(() => window.__haunt.scene.getScenes(true).some((s) => s.scene.key === "Mansion"), null, { timeout: 15000 });
await sleep(2000);

const result = await page.evaluate(
  (ms) =>
    new Promise((resolve) => {
      const c = window.__readbacks;
      const start = { ...c };
      const deltas = [];
      let last = performance.now();
      const t0 = last;
      const tick = (now) => {
        deltas.push(now - last);
        last = now;
        if (now - t0 < ms) requestAnimationFrame(tick);
        else resolve({ deltas, readbacks: { readPixels: c.readPixels - start.readPixels, toDataURL: c.toDataURL - start.toDataURL, toBlob: c.toBlob - start.toBlob } });
      };
      requestAnimationFrame(tick);
    }),
  seconds * 1000,
);
await browser.close();
vite.kill();

const d = result.deltas.slice(1).sort((a, b) => a - b);
const pct = (p) => d[Math.min(d.length - 1, Math.floor((p / 100) * d.length))];
const r = (n) => Math.round(n * 100) / 100;
const summary = {
  label,
  seconds,
  frames: d.length,
  avgMs: r(d.reduce((s, x) => s + x, 0) / d.length),
  p95Ms: r(pct(95)),
  p99Ms: r(pct(99)),
  maxMs: r(d[d.length - 1]),
  longFrames50ms: d.filter((x) => x > 50).length,
  longFrames33ms: d.filter((x) => x > 33.4).length,
  readbacks: result.readbacks,
  errors,
};
writeFileSync(join(outDir, `perf-${label}.json`), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
process.exit(errors.length ? 1 : 0);
