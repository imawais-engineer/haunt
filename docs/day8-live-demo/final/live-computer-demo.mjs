// Throwaway: Computer Demo against the live site. node docs/day8-live-demo/live-computer-demo.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const out = join(dirname(fileURLToPath(import.meta.url)));
const MODE = process.argv[2] || "key";
const URL = "https://imawais-engineer.github.io/haunt/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = { errors: [], failed: [], bad: [], shots: [] };
const b = await chromium.launch({ headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
page.on("console", (m) => m.type() === "error" && log.errors.push(m.text()));
page.on("pageerror", (e) => log.errors.push("pageerror: " + e.message));
page.on("requestfailed", (r) => log.failed.push(r.url() + " " + r.failure()?.errorText));
page.on("response", (r) => r.status() >= 400 && log.bad.push(r.status() + " " + r.url()));
const t0 = Date.now();
const el = () => Math.round((Date.now() - t0) / 1000);
const shot = async (n) => { await page.screenshot({ path: join(out, n + ".png") }); log.shots.push({ n, t: el() }); console.log("shot", n, el()); };
const sig = () => page.screenshot().then(async (buf) => page.evaluate(async (b64) => {
  const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob());
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let green = 0, red = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (Math.abs(d[i] - 0x7b) < 12 && Math.abs(d[i + 1] - 0xe0) < 12 && Math.abs(d[i + 2] - 0x7b) < 12) green++;
    if (Math.abs(d[i] - 0xe0) < 12 && Math.abs(d[i + 1] - 0x6b) < 12 && Math.abs(d[i + 2] - 0x6b) < 12) red++;
  }
  return { green, red };
}, buf.toString("base64")));
await page.goto(URL, { waitUntil: "networkidle" });
await sleep(2000);
await shot(`1-title-${MODE}`);
const box = await page.evaluate(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
if (MODE === "key") await page.keyboard.press("c");
else await page.mouse.click(box.x + ((480 + 14 + 75) / 960) * box.w, box.y + (414 / 740) * box.h);
await sleep(4000);
await shot(`2-demo-badge-${MODE}`);
const base = await sig(); console.log("base sig", base);
let end = null, last = 0, n = 0;
while (el() < 345) {
  await sleep(2000);
  const s = await sig();
  if (el() - last >= 30) { last = el(); await shot(`${MODE}-t${String(el()).padStart(3, "0")}`); }
  if (s.green > base.green + 800 || s.red > base.red + 800) { end = { t: el(), ...s }; break; }
}
await sleep(1500);
await shot(`end-screen-${MODE}`);
log.end = end; log.elapsed = el();
writeFileSync(join(out, `live-computer-log-${MODE}.json`), JSON.stringify(log, null, 2));
console.log(JSON.stringify({ end, errors: log.errors, failed: log.failed, bad: log.bad }));
await b.close();
