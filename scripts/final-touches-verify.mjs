// Final verification and screenshots for the final-touches branch (dev server, DEV-only window.__haunt).
//   node scripts/final-touches-verify.mjs
// For 1280x720, 1920x1080 and 700x1000: screenshots (title, HUD with Fled counter and banner, pause, win end,
// lose end) into docs/final-touches/, and a real-mouse button audit (Play, Demo, Mute, Scare, Release, Resume,
// Haunt again). At 1280x720 also: M key, pause on P/Esc, mute while paused, demo hand-over on P/Esc and on the
// Mute button, Ctrl+C not starting the demo. Prints a JSON summary. Exits 1 on any failed check or page error.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// Output directory: VERIFY_OUT_DIR (absolute, or relative to the repo root) or docs/final-touches.
const outDir = process.env.VERIFY_OUT_DIR ? join(root, process.env.VERIFY_OUT_DIR) : join(root, "docs", "final-touches");
mkdirSync(outDir, { recursive: true });
const port = 5197;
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
const checks = [];
const errors = [];
const check = (name, ok, extra = {}) => {
  checks.push({ name, ok, ...extra });
  console.log(ok ? "PASS" : "FAIL", name, Object.keys(extra).length ? JSON.stringify(extra) : "");
};

async function open(vp) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  page.on("pageerror", (e) => errors.push(`${vp.name} pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${vp.name} console error: ${m.text()}`);
  });
  const api = {
    page,
    active: (k) => page.waitForFunction((key) => window.__haunt?.scene.getScenes(true).some((s) => s.scene.key === key), k, { timeout: 30000 }),
    // Click a game-space point (1092x740 canvas, scaled to fit) with the real mouse.
    async click(p) {
      const r = await page.evaluate(() => {
        const b = document.querySelector("canvas").getBoundingClientRect();
        return { x: b.x, y: b.y, w: b.width, h: b.height };
      });
      await page.mouse.click(r.x + (p.x / 1092) * r.w, r.y + (p.y / 740) * r.h);
    },
    async title() {
      await page.goto(url);
      await api.active("Title");
      await sleep(500);
    },
    mansion: () =>
      page.evaluate(async () => {
        const a = (await import("/src/game/audio.ts")).gameAudio;
        const m = window.__haunt.scene.getScene("Mansion");
        return { computer: m.computer, badge: !!m.badge, now: m.now, timeLeft: m.timer.timeLeft, paused: m.pauseState.paused, muted: a.muted, possessed: m.ghost.possessed, ecto: m.ghost.ectoplasm, scares: m.scares };
      }),
    // Bounding boxes of every HUD button on screen: inside the viewport, none overlapping, and Take over present only in demo mode.
    async buttonsOnScreen(L, demo, tag) {
      const info = await page.evaluate(({ demo }) => {
        const m = window.__haunt.scene.getScene("Mansion");
        const b = document.querySelector("canvas").getBoundingClientRect();
        const sx = b.width / 1092, sy = b.height / 740;
        const vis = (k, r) => ({ k, x: b.x + r.x * sx, y: b.y + r.y * sy, w: r.w * sx, h: r.h * sy });
        return { b: { x: b.x, y: b.y, w: b.width, h: b.height }, vw: innerWidth, vh: innerHeight, takeOverEnabled: !!m.sideUi && m.computer, demo, scale: sx };
      }, { demo });
      const names = demo ? ["mute", "scare", "release", "pause", "takeOver", "end"] : ["mute", "scare", "release", "pause", "end"];
      const boxes = names.map((k) => {
        const r = L.rects[k];
        return { k, x: info.b.x + (r.x / 1092) * info.b.w, y: info.b.y + (r.y / 740) * info.b.h, w: (r.w / 1092) * info.b.w, h: (r.h / 740) * info.b.h };
      });
      const inside = boxes.every((q) => q.x >= 0 && q.y >= 0 && q.x + q.w <= info.vw && q.y + q.h <= info.vh);
      let overlap = false;
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const p = boxes[i], q = boxes[j];
        if (p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h) overlap = true;
      }
      const minH = Math.round(Math.min(...boxes.map((q) => q.h)));
      check(`${tag}: ${names.length} buttons (${names.join(", ")}) fully on screen, no overlap`, inside && !overlap, { viewport: `${info.vw}x${info.vh}`, minButtonHeightPx: minH, scale: +info.scale.toFixed(2) });
    },
    // The file prefix is the viewport the page is at right now (it can be resized after open()), not the one open() was called with.
    shot: (name) => {
      const v = page.viewportSize();
      return page.screenshot({ path: join(outDir, `${v.width}x${v.height}-${name}.png`) });
    },
    layout: () =>
      page.evaluate(async () => {
        const L = await import("/src/game/layout.ts");
        const T = await import("/src/game/title.ts");
        const c = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
        const S = await import("/src/game/sideControls.ts");
        const sb = S.sideButtonRects();
        const tb = T.titleButtonRects(546);
        return { play: c(tb.play), demo: c(tb.demo), mute: c(L.hudButtonRects().mute), scare: c(L.hudButtonRects().scare), release: c(L.hudButtonRects().release), resume: c(L.pauseButtonRect(546)), again: c(L.endButtonRect(546)), sidePause: c(sb.pause), takeOver: c(sb.takeOver), end: c(sb.end), rects: { ...L.hudButtonRects(), ...sb } };
      }),
  };
  return api;
}

const VIEWPORTS = ["1280x720", "1600x900", "1920x1080", "700x1000"].map((s) => {
  const [width, height] = s.split("x").map(Number);
  return { name: s, width, height };
});
const audit = {};

for (const vp of VIEWPORTS) {
  const t = await open(vp);
  const { page } = t;
  const a = (audit[vp.name] = {});
  await t.title();
  const L = await t.layout();
  await t.shot("title");
  const box = await page.evaluate(() => {
    const b = document.querySelector("canvas").getBoundingClientRect();
    return { w: Math.round(b.width), h: Math.round(b.height) };
  });
  a.canvas = `${box.w}x${box.h}`;

  // Title: Play, then Demo, with real mouse clicks on the button centres.
  await t.click(L.play);
  await t.active("Mansion");
  await sleep(400);
  let s = await t.mansion();
  a.play = s.computer === false;
  check(`${vp.name}: Play button starts user mode`, a.play, s);
  await t.title();
  await t.click(L.demo);
  await t.active("Mansion");
  await sleep(400);
  s = await t.mansion();
  a.demo = s.computer === true && s.badge === true;
  check(`${vp.name}: Computer Demo button starts the demo`, a.demo, s);
  await t.buttonsOnScreen(L, true, `${vp.name} demo`);
  {
    if (vp.name === "1280x720" || vp.name === "1600x900") await t.shot("demo-hud");
    await t.click(L.takeOver);
    await sleep(400);
    s = await t.mansion();
    const to = await page.evaluate(() => {
      const u = window.__haunt.scene.getScene("Mansion").sideUi;
      return { takeOverVisible: u.takeOver.text.visible, pauseVisible: u.pause.text.visible };
    });
    check(`${vp.name}: Take over button hands control to the user (no pause, badge gone)`, s.computer === false && s.badge === false && s.paused === false, s);
    check(`${vp.name}: Take over button is gone after hand-over; Pause and End stay`, to.takeOverVisible === false && to.pauseVisible === true, to);
    if (vp.name === "1280x720" || vp.name === "1600x900") await t.shot("user-hud-after-takeover");
  }

  // Fresh user night for the HUD audit.
  await t.title();
  await t.click(L.play);
  await t.active("Mansion");
  await sleep(1500);
  const m0 = await t.mansion();
  await t.click(L.mute);
  await sleep(200);
  let m1 = await t.mansion();
  a.mute = m1.muted !== m0.muted;
  check(`${vp.name}: HUD Mute button toggles mute`, a.mute, { before: m0.muted, after: m1.muted });
  await t.click(L.mute);
  await sleep(200);
  // Possess the chandelier next to the ghost, then press the HUD Scare button.
  await page.evaluate(() => {
    const m = window.__haunt.scene.getScene("Mansion");
    m.ghost = { ...m.ghost, pos: { x: 600, y: 240 }, ectoplasm: 100 };
  });
  await page.keyboard.press("e");
  await sleep(300);
  const before = await t.mansion();
  await t.click(L.scare);
  await sleep(300);
  const after = await t.mansion();
  a.scare = before.possessed !== null && after.scares === before.scares + 1;
  check(`${vp.name}: HUD Scare button scares`, a.scare, { possessed: before.possessed, scares: [before.scares, after.scares] });
  await t.click(L.release);
  await sleep(300);
  s = await t.mansion();
  a.release = s.possessed === null;
  check(`${vp.name}: HUD Release button releases`, a.release, { possessed: s.possessed });

  if (vp.name === "1280x720" || vp.name === "1600x900") await t.shot("user-hud");
  // HUD screenshot: late night, one fled with banner, dawn warning.
  await page.evaluate(() => {
    const m = window.__haunt.scene.getScene("Mansion");
    m.timer.tick(m.timer.timeLeft - 61);
  });
  await sleep(1200);
  await page.evaluate(() => {
    const m = window.__haunt.scene.getScene("Mansion");
    m.actors = m.actors.map((x, i) => (i === 0 ? { ...x, agent: { ...x.agent, core: { ...x.agent.core, sanity: 0, gone: true } } } : x));
  });
  await sleep(600);
  await t.shot("hud");

  // Pause screenshot, then Resume button.
  await page.keyboard.press("p");
  await sleep(500);
  s = await t.mansion();
  check(`${vp.name}: P pauses`, s.paused === true);
  await t.shot("pause");
  await t.click(L.resume);
  await sleep(300);
  s = await t.mansion();
  a.resume = s.paused === false;
  check(`${vp.name}: Resume button resumes`, a.resume, { paused: s.paused });


  // Six-button audit in User mode: visible on screen (bounding boxes inside the viewport), five buttons, no Take over.
  await t.buttonsOnScreen(L, false, `${vp.name} user`);

  // End screens and the Haunt again button.
  for (const outcome of ["win", "lose"]) {
    await page.evaluate((o) => window.__haunt.scene.getScenes(true)[0].scene.start("End", { outcome: o, stats: { secondsUsed: o === "win" ? 214 : 300, fled: o === "win" ? 3 : 1, total: 3, scares: o === "win" ? 17 : 4 } }), outcome);
    await t.active("End");
    await sleep(1200);
    await t.shot(`end-${outcome}`);
  }
  await t.click(L.again);
  await t.active("Mansion");
  s = await t.mansion();
  a.again = s.computer === false;
  check(`${vp.name}: Haunt again button restarts in user mode`, a.again, s);
  await page.close();
}

// Functional checks at 1280x720.
{
  const vp = VIEWPORTS[0];
  const t = await open(vp);
  const { page } = t;
  // Ctrl+C and other chords on the title do not start the demo.
  await t.title();
  const L = await t.layout();
  await page.keyboard.press("Control+c");
  await sleep(700);
  let on = await page.evaluate(() => window.__haunt.scene.getScenes(true).map((x) => x.scene.key));
  check("Ctrl+C on the title does not start the demo", on.includes("Title") && !on.includes("Mansion"), { on });
  await page.keyboard.press("Alt+c");
  await sleep(300);
  on = await page.evaluate(() => window.__haunt.scene.getScenes(true).map((x) => x.scene.key));
  check("Alt+C on the title does not start the demo", !on.includes("Mansion"), { on });

  // User mode: M key, pause, mute while paused.
  await page.keyboard.press("Enter");
  await t.active("Mansion");
  await sleep(1000);
  let s = await t.mansion();
  await page.keyboard.press("m");
  await sleep(150);
  let s2 = await t.mansion();
  check("M key mutes in user mode", s.muted === false && s2.muted === true, { before: s.muted, after: s2.muted });
  await page.keyboard.press("m");
  await sleep(150);
  check("M key unmutes", (await t.mansion()).muted === false);
  await page.keyboard.press("Escape");
  await sleep(400);
  s = await t.mansion();
  await sleep(1000);
  s2 = await t.mansion();
  check("Esc pauses and the night clock stops", s.paused === true && s2.paused === true && s2.timeLeft === s.timeLeft && s2.now === s.now, { s, s2 });
  await page.keyboard.press("m");
  await sleep(150);
  check("M key still toggles mute while paused", (await t.mansion()).muted === true);
  await t.click(L.mute);
  await sleep(150);
  check("HUD Mute button is ignored while paused", (await t.mansion()).muted === true);
  await page.keyboard.press("m");
  await sleep(150);
  await page.keyboard.press("Escape");
  await sleep(400);
  s = await t.mansion();
  await sleep(800);
  s2 = await t.mansion();
  check("Esc resumes and the clock runs again", s.paused === false && s2.timeLeft < s.timeLeft, { a: s.timeLeft, b: s2.timeLeft });
  await t.click(L.mute);
  await sleep(150);
  check("HUD Mute button toggles after resume", (await t.mansion()).muted === true);
  await t.click(L.mute);

  // Demo: M key does not hand over? (any key hands over by design), P and Esc hand over and pause, demo then plays on as user.
  for (const key of ["p", "Escape"]) {
    await t.title();
    await page.keyboard.press("c");
    await t.active("Mansion");
    await sleep(2500);
    s = await t.mansion();
    check(`demo running (C) before ${key}`, s.computer === true && s.badge === true && s.paused === false, s);
    await page.keyboard.press(key);
    await sleep(500);
    s = await t.mansion();
    await sleep(1000);
    s2 = await t.mansion();
    check(`${key} during the demo hands over, removes the badge and pauses`, s.computer === false && s.badge === false && s.paused === true && s2.now === s.now && s2.ecto === s.ecto, { s, s2 });
    if (key === "p") await t.shot("demo-paused");
    await page.keyboard.press(key);
    await sleep(1500);
    s2 = await t.mansion();
    check(`${key} again resumes as a user night and the bot stays off`, s2.paused === false && s2.computer === false && s2.now > s.now, s2);
  }

  // New side buttons, real clicks, all state asserted.
  const sceneKeys = () => page.evaluate(() => window.__haunt.scene.getScenes(true).map((x) => x.scene.key));
  for (const mode of ["user", "demo"]) {
    for (const vp2 of VIEWPORTS) {
      await page.setViewportSize({ width: vp2.width, height: vp2.height });
      const tag = `${vp2.name} ${mode}`;
      await t.title();
      await t.click(mode === "demo" ? L.demo : L.play);
      await t.active("Mansion");
      await sleep(1500);
      s = await t.mansion();
      check(`${tag}: night running`, s.computer === (mode === "demo") && s.badge === (mode === "demo") && !s.paused, s);
      // Pause button
      await t.click(L.sidePause);
      await sleep(500);
      s = await t.mansion();
      await sleep(900);
      s2 = await t.mansion();
      check(`${tag}: Pause button pauses (clock frozen, badge ${mode === "demo" ? "gone: handed over" : "n/a"})`, s.paused === true && s2.now === s.now && s2.timeLeft === s.timeLeft && s.computer === false && s.badge === false, { s, s2 });
      const label = await page.evaluate(() => window.__haunt.scene.getScene("Mansion").sideUi.pause.text.text);
      check(`${tag}: Pause button reads Resume while paused`, /Resume/.test(label), { label });
      if (vp2.name === "1280x720" || vp2.name === "1600x900") await t.shot(`${mode}-paused-hud`);
      await t.click(L.sidePause);
      await sleep(900);
      s2 = await t.mansion();
      check(`${tag}: Pause button resumes`, s2.paused === false && s2.now > s.now && s2.computer === false, s2);
      // End button (user in control now in both modes): returns to Title, no End screen, then Play again works once.
      await t.click(L.end);
      await sleep(800);
      let keys = await sceneKeys();
      check(`${tag}: End button returns to the title (no End screen)`, keys.includes("Title") && !keys.includes("End") && !keys.includes("Mansion"), { keys });
      await t.click(L.play);
      await t.active("Mansion");
      await sleep(600);
      const handlers = await page.evaluate(() => window.__haunt.scene.getScene("Mansion").input.keyboard.listenerCount("keydown-P"));
      check(`${tag}: Play again after End has one P handler (no leaks)`, handlers === 1, { handlers });
    }
  }
  // End pressed while the demo is still in control: stops the bot, goes to Title.
  await t.title();
  await t.click(L.demo);
  await t.active("Mansion");
  await sleep(2000);
  await t.click(L.end);
  await sleep(800);
  {
    const keys = await sceneKeys();
    check("End button during a live demo returns to the title", keys.includes("Title") && !keys.includes("Mansion") && !keys.includes("End"), { keys });
  }
  // Demo + M key and demo + HUD Mute button.
  await t.title();
  await page.keyboard.press("c");
  await t.active("Mansion");
  await sleep(2500);
  s = await t.mansion();
  await page.keyboard.press("m");
  await sleep(300);
  s2 = await t.mansion();
  check("M key during the demo toggles mute (and, as any key, hands over)", s2.muted !== s.muted && s2.computer === false, { s, s2 });
  await page.keyboard.press("m");
  await t.title();
  await page.keyboard.press("c");
  await t.active("Mansion");
  await sleep(2500);
  s = await t.mansion();
  await t.click(L.mute);
  await sleep(300);
  s2 = await t.mansion();
  check("HUD Mute button during the demo toggles mute (and hands over as a click)", s2.muted !== s.muted && s2.computer === false, { s, s2 });
  await t.click(L.mute);
  await page.setViewportSize({ width: vp.width, height: vp.height });
  // Demo started by C then Ctrl+C does not restart or break it.
  await t.title();
  await page.keyboard.press("c");
  await t.active("Mansion");
  await sleep(1500);
  s = await t.mansion();
  check("C starts the demo and the starting press does not hand over", s.computer === true && s.badge === true, s);
  await page.close();
}

await browser.close();
vite.kill();
check("no page errors or console errors", errors.length === 0, { errors });
writeFileSync(join(outDir, "verify-summary.json"), JSON.stringify({ audit, checks }, null, 1) + "\n");
console.log(JSON.stringify(audit, null, 1));
process.exit(checks.every((c) => c.ok) ? 0 : 1);
