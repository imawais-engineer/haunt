// Screenshot tool for visual comparison. Starts a Vite dev server, then for each viewport
// captures the title, mid-game, win-end and lose-end screens.
//
//   node scripts/visual-shots.mjs <outDir> [WxH ...]     (default viewports: 1280x720 1920x1080 700x1000)
//
// Output files: <WxH>-title.png, <WxH>-mid.png, <WxH>-end-win.png, <WxH>-end-lose.png.
// Uses the DEV-only window.__haunt handle. Exits 1 on any page error.

import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [outArg, ...vpArgs] = process.argv.slice(2);
if (!outArg) throw new Error("usage: node scripts/visual-shots.mjs <outDir> [WxH ...]");
const outDir = resolve(root, outArg);
mkdirSync(outDir, { recursive: true });
const viewports = (vpArgs.length ? vpArgs : ["1280x720", "1920x1080", "700x1000"]).map((s) => {
  const [width, height] = s.split("x").map(Number);
  if (!width || !height) throw new Error(`bad viewport: ${s}`);
  return { name: s, width, height };
});

const freePort = () =>
  new Promise((res, rej) => {
    const srv = createServer();
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => res(port));
    });
    srv.on("error", rej);
  });
const port = await freePort();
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

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});
const errors = [];
const active = (page, key) => page.waitForFunction((k) => window.__haunt?.scene.getScenes(true).some((s) => s.scene.key === k), key, { timeout: 30000 });

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  page.on("pageerror", (e) => errors.push(`${vp.name} pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${vp.name} console error: ${m.text()}`);
  });
  const shot = (name) => page.screenshot({ path: join(outDir, `${vp.name}-${name}.png`) });

  await page.goto(url);
  await active(page, "Title");
  await sleep(800);
  await shot("title");

  await page.mouse.click(vp.width / 2, vp.height / 2);
  await active(page, "Mansion");
  await sleep(4000);
  // Possess the nearest object and scare so labels, possession glow and the ghost are visible.
  await page.evaluate(async () => {
    const { possess } = await import("/src/core/possession.ts");
    const m = window.__haunt.scene.getScene("Mansion");
    m.ghost = possess({ ...m.ghost, ectoplasm: Math.max(m.ghost.ectoplasm, 60) }, "chandelier");
    m.ghost.pos && Object.assign(m.ghost.pos, { x: 600, y: 240 });
    m.doScare?.();
  });
  await sleep(600);
  await shot("mid");

  for (const outcome of ["win", "lose"]) {
    await page.evaluate((o) => window.__haunt.scene.getScenes(true)[0].scene.start("End", { outcome: o }), outcome);
    await active(page, "End");
    await sleep(1200);
    await shot(`end-${outcome}`);
  }
  await page.close();
  console.log(`captured ${vp.name}`);
}
await browser.close();
vite.kill();
if (errors.length) console.error(errors.join("\n"));
process.exit(errors.length ? 1 : 0);
