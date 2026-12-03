// Throwaway: live Computer Demo run (B). node docs/live-after-merge/live-demo.mjs [url] [attempt]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const url = process.argv[2] ?? "https://imawais-engineer.github.io/haunt/";
const tag = process.argv[3] ?? "1";
const out = join(dirname(fileURLToPath(import.meta.url)), "demo");
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [], failed = [], bad = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push("pageerror " + e.message));
page.on("requestfailed", (r) => failed.push(r.url()));
page.on("response", (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
await page.goto(url, { waitUntil: "load" });
await page.waitForSelector("canvas");
await sleep(2500);
await page.keyboard.press("c");
const t0 = Date.now();
const wall = () => Math.round((Date.now() - t0) / 1000);
// Pause button column (right side) is present during the night and absent on the end screen.
const clip = { x: 1050, y: 20, width: 110, height: 40 };
const sig = async () => {
  const b64 = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (d) => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(d), (c) => c.charCodeAt(0))], { type: "image/png" }));
    const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext("2d"); x.drawImage(bmp, 0, 0);
    const p = x.getImageData(0, 0, bmp.width, bmp.height).data; let s = 0;
    for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2];
    return s / (p.length / 4) / 3;
  }, b64);
};
await sleep(2000);
const base = await sig();
const log = [];
let ended = null, hits = 0;
while (wall() < 420) {
  const s = await sig();
  hits = Math.abs(s - base) > 25 ? hits + 1 : 0;
  if (wall() % 20 < 2 || log.length === 0) {
    const f = `${tag}-t${String(wall()).padStart(3, "0")}.png`;
    await page.screenshot({ path: join(out, f) });
    log.push({ wall: wall(), f });
    console.log(wall(), f, Math.round(s));
  }
  if (hits >= 3) { ended = wall(); break; }
  await sleep(1000);
}
await sleep(2500);
await page.screenshot({ path: join(out, `${tag}-end.png`) });
console.log("ended at wall", ended);
writeFileSync(join(out, `${tag}-log.json`), JSON.stringify({ ended, log, errors, failed, bad }, null, 1));
console.log(JSON.stringify({ errors, failed, bad }));
await browser.close();
