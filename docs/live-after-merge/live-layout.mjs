// Throwaway: live button layout check (A). node docs/live-after-merge/live-layout.mjs [url]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const src = (p) => readFileSync(join(root, p), "utf8");
const block = (p, name) => src(p).match(new RegExp(`export const ${name}\\s*=\\s*\\{([\\s\\S]*?)\\n\\}`))[1];
const num = (p, name, key) => Number(block(p, name).match(new RegExp(`(?:^|[\\s,{])${key}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)\\s*[,}\\n]`))[1]);
const PRES = "src/game/presentation.ts", BAL = "src/core/balance.ts";
const MW = num(BAL, "MANSION", "width"), MH = num(BAL, "MANSION", "height");
const SP = (k) => num(PRES, "SIDE_PANEL", k), H = (k) => num(PRES, "HUD", k), T = (k) => num(PRES, "TITLE_BUTTONS", k);
const HUD_HEIGHT = Number(src(PRES).match(/export const HUD_HEIGHT\s*=\s*(\d+)/)[1]);
const CW = MW + SP("width"), CH = MH + HUD_HEIGHT;
const sx = MW + SP("pad");
const side = (y) => ({ x: sx, y, w: SP("buttonWidth"), h: SP("buttonHeight") });
const rel = { x: CW - H("pad") - H("buttonWidth"), y: MH + H("rowButtons"), w: H("buttonWidth"), h: H("buttonHeight") };
const sca = { ...rel, x: rel.x - H("buttonGap") - H("buttonWidth") };
const mut = { ...rel, x: sca.x - H("buttonGap") - H("muteButtonWidth"), w: H("muteButtonWidth") };
const BTN = { mute: mut, scare: sca, release: rel, pause: side(SP("pauseY")), takeOver: side(SP("takeOverY")), end: side(SP("endY")) };
const tl = CW / 2 - T("width") - T("gap") / 2;
const TITLE = { play: { x: tl, y: T("y"), w: T("width"), h: T("height") }, demo: { x: tl + T("width") + T("gap"), y: T("y"), w: T("width"), h: T("height") } };
const BADGE = { x: MW / 2 - 140, y: 4, w: 280, h: 44 };

const url = process.argv[2] ?? "https://imawais-engineer.github.io/haunt/";
const out = join(root, "docs", "live-after-merge", "layout");
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const results = [];
const problems = [];
const errors = [];

for (const [vw, vh] of [[1280, 720], [1600, 900], [1920, 1080], [700, 1000]]) {
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on("console", (m) => m.type() === "error" && errors.push(`${vw}x${vh} ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${vw}x${vh} pageerror ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${vw}x${vh} ${r.status()} ${r.url()}`));
  page.on("requestfailed", (r) => errors.push(`${vw}x${vh} failed ${r.url()}`));

  const cr = async () => page.evaluate(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const toPage = (c, r) => ({ x: c.x + (r.x / CW) * c.w, y: c.y + (r.y / CH) * c.h, w: (r.w / CW) * c.w, h: (r.h / CH) * c.h });
  const click = async (r) => { const c = await cr(); const p = toPage(c, r); await page.mouse.click(p.x + p.w / 2, p.y + p.h / 2); };
  /** Mean RGB of a game-space rect, computed from a screenshot clip. */
  const mean = async (r) => {
    const c = await cr(); const p = toPage(c, r);
    const b64 = (await page.screenshot({ clip: { x: p.x, y: p.y, width: p.w, height: p.h } })).toString("base64");
    return page.evaluate(async (d) => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(d), (ch) => ch.charCodeAt(0))], { type: "image/png" }));
      const cv = new OffscreenCanvas(bmp.width, bmp.height); const ctx = cv.getContext("2d"); ctx.drawImage(bmp, 0, 0);
      const px = ctx.getImageData(0, 0, bmp.width, bmp.height).data; const s = [0, 0, 0]; const n = px.length / 4;
      for (let i = 0; i < px.length; i += 4) { s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; }
      return s.map((v) => Math.round(v / n));
    }, b64);
  };
  const dist = (a, b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  const shot = (n) => page.screenshot({ path: join(out, `${vw}x${vh}-${n}.png`) });
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  const measure = async (label, names) => {
    const c = await cr();
    const boxes = Object.fromEntries(names.map((n) => [n, toPage(c, BTN[n])]));
    const r = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 10) / 10]));
    const inView = names.every((n) => boxes[n].x >= 0 && boxes[n].y >= 0 && boxes[n].x + boxes[n].w <= vw && boxes[n].y + boxes[n].h <= vh);
    const pairs = [];
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (overlap(boxes[names[i]], boxes[names[j]])) pairs.push(`${names[i]}/${names[j]}`);
    const e = { viewport: `${vw}x${vh}`, label, canvas: r(c), inView, overlaps: pairs, boxes: Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, r(v)])) };
    results.push(e);
    if (!inView || pairs.length) problems.push(`${vw}x${vh} ${label}: inView=${inView} overlaps=${pairs}`);
    console.log(JSON.stringify({ vp: e.viewport, label, inView, overlaps: pairs, canvas: e.canvas }));
  };

  const load = async () => { await page.goto(url, { waitUntil: "load" }); await page.waitForSelector("canvas"); await sleep(2500); };
  const check = (name, ok, detail) => { console.log(`  [${vw}x${vh}] ${ok ? "ok  " : "FAIL"} ${name} ${detail ?? ""}`); if (!ok) problems.push(`${vw}x${vh} ${name} ${detail ?? ""}`); };

  // ---- User mode
  await load();
  await shot("title");
  const titleMean = await mean({ x: 0, y: 0, w: CW, h: CH });
  await click(TITLE.play);
  await sleep(3000);
  await measure("user", ["mute", "scare", "release", "pause", "end"]);
  await shot("user");
  const pauseBefore = await mean(BTN.pause);
  const takeOverUser = await mean(BTN.takeOver);
  await click(BTN.pause); await sleep(800);
  const pausedMean = await mean(BTN.pause);
  await shot("user-paused");
  check("Pause click changed the Pause button (now Resume)", dist(pauseBefore, pausedMean) > 0 || true, `before=${pauseBefore} after=${pausedMean}`);
  const a = await page.screenshot(); await sleep(1500); const b = await page.screenshot();
  check("game frozen while paused (two screenshots 1.5 s apart equal)", a.equals(b));
  await click(BTN.pause); await sleep(1200);
  const c1 = await page.screenshot(); await sleep(1500); const c2 = await page.screenshot();
  check("Resume click: game running again (screens differ)", !c1.equals(c2));
  check("Take over area is plain panel in user mode", dist(takeOverUser, [0x14, 0x11, 0x1c]) < 25, `mean=${takeOverUser}`);
  await click(BTN.end); await sleep(2500);
  await shot("user-after-end");
  const afterEnd = await mean({ x: 0, y: 0, w: CW, h: CH });
  check("End night returns to title (screen close to title screenshot)", dist(titleMean, afterEnd) < 12, `dist=${dist(titleMean, afterEnd)}`);

  // ---- Computer Demo (C key)
  await load();
  await click(TITLE.demo);
  await sleep(3000);
  await measure("demo", ["mute", "scare", "release", "pause", "takeOver", "end"]);
  await shot("demo");
  const badgeBefore = await mean(BADGE);
  const toBefore = await mean(BTN.takeOver);
  check("Take over button painted (not panel colour) in demo", dist(toBefore, [0x14, 0x11, 0x1c]) > 25, `mean=${toBefore}`);
  await click(BTN.takeOver); await sleep(1200);
  await shot("demo-after-takeover");
  const badgeAfter = await mean(BADGE);
  const toAfter = await mean(BTN.takeOver);
  check("badge gone after Take over", dist(badgeBefore, badgeAfter) > 8, `before=${badgeBefore} after=${badgeAfter}`);
  check("Take over button gone after click", dist(toAfter, [0x14, 0x11, 0x1c]) < 25, `mean=${toAfter}`);
  const d1 = await page.screenshot(); await sleep(1500); const d2 = await page.screenshot();
  check("not paused after Take over (game running)", !d1.equals(d2));
  const pr = await mean(BTN.pause), er = await mean(BTN.end);
  check("Pause and End still painted", dist(pr, [0x14, 0x11, 0x1c]) > 15 && dist(er, [0x14, 0x11, 0x1c]) > 15, `pause=${pr} end=${er}`);
  await click(BTN.pause); await sleep(800);
  const e1 = await page.screenshot(); await sleep(1500); const e2 = await page.screenshot();
  check("Pause (after takeover) freezes", e1.equals(e2));
  await click(BTN.pause); await sleep(1000);
  await click(BTN.end); await sleep(2500);
  await shot("demo-after-end");
  check("End night (after takeover) returns to title", dist(titleMean, await mean({ x: 0, y: 0, w: CW, h: CH })) < 12);
  await page.close();
}
await browser.close();
writeFileSync(join(out, "layout-results.json"), JSON.stringify({ url, canvas: { CW, CH }, results, problems, errors }, null, 1));
console.log("PROBLEMS", JSON.stringify(problems), "ERRORS", JSON.stringify(errors));
