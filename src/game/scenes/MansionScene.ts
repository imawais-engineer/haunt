import Phaser from "phaser";
import { ECTOPLASM, GHOST, MANSION, PHOTOGRAPHER, OBJECT_POSITIONS, SCARE_OBJECTS, type InvestigatorKind, type RoomId } from "../../core/balance";
import { isReady } from "../../core/ectoplasm";
import { agentState, behaviourOf, createAgent, flashRevealsGhost, type Behaviour, type Point } from "../../core/investigator";
import { distance, type ObjectId } from "../../core/mansion";
import { NightTimer, nightOutcome } from "../../core/night";
import {
  createActor,
  createGhost,
  ghostRevealed,
  glowingObjects,
  headFor,
  possess,
  possessableObject,
  release,
  scare,
  drift,
  updateWorld,
  type Actor,
  type Ghost,
} from "../../core/possession";
import { Hud } from "../../ui/hud";
import { createButton, type ButtonHandle } from "../../ui/button";
import { pauseButtonRect } from "../layout";
import { isPlayfieldPoint, pauseButtonClick, pauseButtonLabel, sideButtonRects, SIDE_PANEL_RECT, takeOverClick } from "../sideControls";
import { initialPause, togglePause, resumePause, type PauseState } from "../pause";
import { bannerAlpha, bannerForTransition, countGone, currentBanner, emptyBanners, enqueueBanner, initialDawnWarning, inDawnWarning, nightSecondsUsed, stepDawnWarning, tickBanners, type BannerQueue, type DawnWarningState } from "../progress";
import { gameAudio } from "../audio";
import { bindKeys, onCanvasPress } from "../input";
import { resolveClick } from "../clicks";
import { decide, initialMemory, shouldHandOver, type ComputerCommand, type ComputerMemory, type ComputerView } from "../computer";
import { advanceStride, barkFor, candleFlicker, ectoFlashFor, ghostBob, ghostTrailFade, headingGaveUp, insufficientMessage, noticeFade, scareBlockedMessage, effectProgress, clampPoint, facingFor, flareEnvelope, keyDirection, shakeOffset, trailFade, updateGhostTrail, updateTrail, walkBob, type TrailMark } from "../effects";
import { drawStaticDressing, ensureGlowTexture } from "./dressingArt";
import { drawObjectArt } from "./objectArt";
import { createWispPool, spawnBurst, updateWisps, wispFade, budgetLimit, smoothFrameMs, unit } from "../wisps";
import { createMotes, updateMotes, moteTwinkle } from "../motes";
import { pillWord } from "../pillWords";
import { roomGlowPoints } from "../dressing";
import { clampRect, pillRect, resolveLabels, type Rect } from "../labels";
import { CANVAS, ACTOR_LOOK, COMPUTER, COLORS, FIGURE, PAUSE, PROGRESS, SIDE_PANEL, DRESSING, DRESS_COLORS, FONT, FX, FX_COLORS, GHOST_GLOW, GHOST_TRAIL, KIND_LABELS, MOTES, WISPS, LABEL_STYLE, OBJECT_LABELS, POLISH, POLISH_COLORS, ROOM_LABELS, SIZES, STATE_COLORS, TEXT } from "../presentation";

const KINDS: readonly InvestigatorKind[] = ["skeptic", "medium", "photographer"];
const ROOM_IDS = Object.keys(MANSION.rooms) as RoomId[];

/** Renders the Spec 3 model and forwards input. All rules live in src/core. */
export class MansionScene extends Phaser.Scene {
  private ghost!: Ghost;
  private actors!: Actor[];
  private timer!: NightTimer;
  private now = 0;
  private driftTarget: Point | null = null;
  private g!: Phaser.GameObjects.Graphics;
  private hud!: Hud;
  private actorLabels = new Map<InvestigatorKind, Phaser.GameObjects.Text>();
  private objectLabels = new Map<ObjectId, Phaser.GameObjects.Text>();
  private labelG!: Phaser.GameObjects.Graphics;
  private glows: { img: Phaser.GameObjects.Image; base: number; phase: number; rate: number }[] = [];
  private fogImg!: Phaser.GameObjects.Image;
  private wisps = createWispPool();
  private motes = createMotes();
  private frameMs = 16;
  private ghostTrail: TrailMark[] = [];
  private ended = false;
  private keys: Record<"left" | "right" | "up" | "down" | "a" | "d" | "w" | "s", Phaser.Input.Keyboard.Key> | null = null;
  private scareFx = new Map<ObjectId, number>();
  private stride = new Map<InvestigatorKind, number>();
  private facing = new Map<InvestigatorKind, 1 | -1>();
  private lastX = new Map<InvestigatorKind, number>();
  private wasFleeing = new Set<InvestigatorKind>();
  private trails = new Map<InvestigatorKind, TrailMark[]>();
  private notice: { text: string; born: number } | null = null;
  private noticeText!: Phaser.GameObjects.Text;
  private lastState = new Map<InvestigatorKind, string>();
  private barks = new Map<InvestigatorKind, { text: string; born: number }>();
  private barkTexts = new Map<InvestigatorKind, Phaser.GameObjects.Text>();
  /** Computer Mode: true while the bot plays. Any user press sets it false for the rest of the night. */
  private computer = false;
  private computerMemory: ComputerMemory = initialMemory;
  private computerStartedAt = 0;
  private badge: Phaser.GameObjects.Container | null = null;
  private pauseState: PauseState = initialPause;
  private sideUi: { pause: ButtonHandle; takeOver: ButtonHandle } | null = null;
  private pauseUi: { items: Phaser.GameObjects.GameObject[]; button: ButtonHandle } | null = null;
  private scares = 0;
  private dawnWarning: DawnWarningState = initialDawnWarning;
  private banners: BannerQueue = emptyBanners;
  private bannerG!: Phaser.GameObjects.Graphics;
  private bannerText!: Phaser.GameObjects.Text;

  constructor() {
    super("Mansion");
  }

  init(data?: { computer?: boolean }): void {
    this.computer = data?.computer === true;
  }

  create(): void {
    this.computerMemory = initialMemory;
    this.computerStartedAt = performance.now();
    this.badge = null;
    this.pauseState = initialPause;
    this.scares = 0;
    this.dawnWarning = initialDawnWarning;
    this.banners = emptyBanners;
    gameAudio.setPaused(false);
    this.ghost = createGhost(ECTOPLASM.start);
    this.actors = KINDS.map((k) => createActor(createAgent(k, 0)));
    this.timer = new NightTimer();
    this.now = 0;
    this.driftTarget = null;
    this.ended = false;
    this.actorLabels = new Map();
    this.objectLabels = new Map();
    this.ghostTrail = [];
    this.scareFx = new Map();
    this.stride = new Map();
    this.facing = new Map();
    this.lastX = new Map();
    this.wasFleeing = new Set();
    this.trails = new Map();
    this.notice = null;
    this.lastState = new Map();
    this.barks = new Map();
    this.barkTexts = new Map();
    gameAudio.startHum();
    this.events.once("shutdown", () => {
      gameAudio.stopHum();
      gameAudio.setPaused(false);
    });

    // Static dressing is drawn once into its own Graphics under everything else.
    // Baked once into a texture (a Graphics would be re-triangulated every frame). Cached across scene restarts.
    this.bake("mansion-static", (g) => drawStaticDressing(g));
    this.add.image(0, 0, "mansion-static").setOrigin(0, 0).setDepth(-10);
    this.g = this.add.graphics();
    this.wisps = createWispPool();
    this.motes = createMotes();
    this.frameMs = 16;
    this.buildAtmosphere();
    ensureGlowTexture(this);
    this.glows = [];
    const addGlow = (x: number, y: number, scale: number, alpha: number, phase: number) => {
      const img = this.add.image(x, y, DRESSING.glowKey).setTint(DRESS_COLORS.candleGlow).setBlendMode(Phaser.BlendModes.ADD).setDepth(0.5);
      img.setDisplaySize(DRESSING.glowTexture * scale, DRESSING.glowTexture * scale);
      this.glows.push({ img, base: alpha, phase, rate: DRESSING.glowRateMin + unit(phase * 7.3 + x) * (DRESSING.glowRateMax - DRESSING.glowRateMin) });
    };
    roomGlowPoints().forEach((p, i) => addGlow(p.x, p.y, DRESSING.roomGlowScale, DRESSING.roomGlowAlpha, i * 1.7));
    SCARE_OBJECTS.forEach((o, i) => addGlow(OBJECT_POSITIONS[o.id].x, OBJECT_POSITIONS[o.id].y, DRESSING.objectGlowScale, DRESSING.objectGlowAlpha, i * 0.9 + 0.5));
    const labelStyle = { fontFamily: FONT.family, fontSize: FONT.small, color: COLORS.roomLabel, stroke: "#000000", strokeThickness: 3 };
    for (const id of ROOM_IDS) {
      const r = MANSION.rooms[id];
      this.add.text(r.x + SIZES.roomLineWidth * 2, r.y + SIZES.roomLineWidth * 2, ROOM_LABELS[id], labelStyle);
    }
    for (const o of SCARE_OBJECTS) {
      const p = OBJECT_POSITIONS[o.id];
      this.objectLabels.set(o.id, this.add.text(p.x, p.y + LABEL_STYLE.objectOffsetY, OBJECT_LABELS[o.id], labelStyle).setOrigin(0.5, 0).setDepth(3));
    }
    this.labelG = this.add.graphics().setDepth(3.5);
    for (const k of KINDS) {
      this.actorLabels.set(k, this.add.text(0, 0, "", { fontFamily: FONT.family, fontSize: LABEL_STYLE.fontPx, color: COLORS.text }).setOrigin(0.5).setDepth(4));
    }
    for (const k of KINDS) {
      this.barkTexts.set(k, this.add.text(0, 0, "", { fontFamily: FONT.family, fontSize: POLISH.barkFontPx, color: POLISH_COLORS.bark, backgroundColor: "#14111ccc", padding: { x: 4, y: 2 } }).setOrigin(0.5).setDepth(5).setVisible(false));
    }
    this.noticeText = this.add.text(0, 0, "", { fontFamily: FONT.family, fontSize: FONT.medium, color: POLISH_COLORS.notice, stroke: "#000000", strokeThickness: 3 }).setOrigin(0.5).setDepth(6).setVisible(false);
    this.bannerG = this.add.graphics().setDepth(PROGRESS.bannerDepth);
    this.bannerText = this.add
      .text(MANSION.width / 2, PROGRESS.bannerY, "", { fontFamily: FONT.family, fontSize: PROGRESS.bannerFontPx, color: PROGRESS.bannerText, stroke: "#000000", strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(PROGRESS.bannerDepth + 1)
      .setVisible(false);
    // HUD clicks are ignored while paused. The M key (below) still toggles mute.
    this.hud = new Hud(this, KINDS, {
      onScare: () => this.doScare(),
      onRelease: () => this.doRelease(),
      onMute: () => {
        if (!this.pauseState.paused) gameAudio.toggleMute();
      },
    });
    this.buildSideControls();
    this.buildPauseUi();

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.onClick({ x: p.worldX, y: p.worldY }));
    this.events.once("shutdown", () => {
      this.pauseUi = null;
      this.sideUi = null;
    });
    if (this.computer) this.startComputerMode();
    const bound = bindKeys(this.input.keyboard, Phaser.Input.Keyboard.KeyCodes, {
      onScare: () => this.doScare(),
      onPossess: () => this.doPossess(),
      onRelease: () => this.doRelease(),
      onMute: () => gameAudio.toggleMute(),
      onPause: () => this.togglePause(),
    });
    this.keys = bound.keys as typeof this.keys;
    this.events.once("shutdown", () => {
      bound.dispose();
      this.keys = null;
    });
  }

  private onClick(p: Point): void {
    if (this.pauseState.paused || !isPlayfieldPoint(p)) return;
    const r = resolveClick(this.ghost, p);
    if (r.scare) return this.doScare();
    if (r.driftTarget !== undefined) this.driftTarget = r.driftTarget;
    if (r.notice) this.showNotice(r.notice);
    this.ghost = r.ghost;
  }

  /** Shows the badge and listens for the first user press after the one that started the demo. */
  private startComputerMode(): void {
    const c = COMPUTER;
    const title = this.add.text(0, 0, c.badgeText, { fontFamily: FONT.family, fontSize: c.badgeFontPx, color: c.badgeColor, stroke: "#000000", strokeThickness: 3 }).setOrigin(0.5, 0);
    const sub = this.add.text(0, title.height + c.badgeSubGap, c.badgeSubtext, { fontFamily: FONT.family, fontSize: c.badgeSubFontPx, color: c.badgeSubColor, stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5, 0);
    const w = Math.max(title.width, sub.width) + c.badgePadX * 2;
    const h = title.height + sub.height + c.badgeSubGap + c.badgePadY * 2;
    const box = this.add.graphics();
    box.fillStyle(c.badgeFill, c.badgeFillAlpha).fillRoundedRect(-w / 2, -c.badgePadY, w, h, c.badgeRadius);
    box.lineStyle(c.badgeLineWidth, c.badgeBorder, c.badgeLineAlpha).strokeRoundedRect(-w / 2, -c.badgePadY, w, h, c.badgeRadius);
    this.badge = this.add.container(c.badgeX, c.badgeY, [box, title, sub]).setDepth(c.badgeDepth);
    const press = (time: number, repeat?: boolean) => {
      if (this.computer && shouldHandOver({ time, repeat }, this.computerStartedAt)) this.handOverToUser();
    };
    const onKey = (e: KeyboardEvent) => press(e.timeStamp, e.repeat);
    const onPointer = (p: Phaser.Input.Pointer) => press(p.event?.timeStamp ?? performance.now());
    this.input.keyboard?.on("keydown", onKey);
    this.input.on("pointerdown", onPointer);
    // HUD buttons stop Phaser's pointerdown, so also watch the canvas itself: a click on Scare, Release or Mute is a user press too.
    const stopCanvas = onCanvasPress(this.game.canvas, (t) => press(t));
    this.events.once("shutdown", () => {
      this.input.keyboard?.off("keydown", onKey);
      this.input.off("pointerdown", onPointer);
      stopCanvas();
    });
  }

  /** Switches to user control and removes the badge. */
  private handOverToUser(): void {
    this.computer = false;
    this.badge?.destroy();
    this.badge = null;
    this.sideUi?.takeOver.setEnabled(false);
  }

  /** Side column: Pause/Resume, Take over (demo only, gone once the user is in control) and End (quit to Title). */
  private buildSideControls(): void {
    const S = SIDE_PANEL;
    const r = sideButtonRects();
    this.add
      .graphics()
      .setDepth(S.depth - 1)
      .fillStyle(S.fill)
      .fillRect(SIDE_PANEL_RECT.x, SIDE_PANEL_RECT.y, SIDE_PANEL_RECT.w, SIDE_PANEL_RECT.h)
      .lineStyle(2, S.edge)
      .lineBetween(SIDE_PANEL_RECT.x, 0, SIDE_PANEL_RECT.x, SIDE_PANEL_RECT.h);
    const base = { fontPx: S.fontPx, depth: S.depth };
    const pause = createButton(this, r.pause, pauseButtonLabel(false), {
      ...base,
      onActivate: () => {
        // During a demo the capture-phase canvas listener has already handed over; do it here too so a tap without that listener behaves the same.
        if (pauseButtonClick({ demoActive: this.computer }).handOver) this.handOverToUser();
        this.togglePause();
      },
    });
    const takeOver = createButton(this, r.takeOver, S.takeOverLabel, {
      ...base,
      palette: S.takeOverPalette,
      onActivate: () => {
        if (takeOverClick({ demoActive: this.computer }).handOver) this.handOverToUser();
      },
    });
    takeOver.setEnabled(this.computer);
    createButton(this, r.end, S.endLabel, { ...base, palette: S.endPalette, onActivate: () => this.endNight() });
    this.sideUi = { pause, takeOver };
  }

  /** Quit to the title: no result recorded. Stops the bot, silences the hum, and the shutdown handlers remove every listener. */
  private endNight(): void {
    if (this.ended) return;
    this.ended = true;
    this.computer = false;
    this.pauseState = initialPause;
    gameAudio.stopHum();
    gameAudio.setPaused(false);
    this.scene.start("Title");
  }

  /** One bot step: build what a human can see, decide, and route commands through the human handlers. */
  private runComputer(): void {
    const view: ComputerView = {
      now: this.now,
      ghost: { ectoplasm: Math.floor(this.ghost.ectoplasm), possessed: this.ghost.possessed, heading: this.ghost.heading },
      investigators: this.actors.map((a) => ({ pos: a.pos, sanity: Math.ceil(a.agent.core.sanity), state: agentState(a.agent) })),
    };
    const r = decide(view, this.computerMemory);
    this.computerMemory = r.memory;
    for (const c of r.commands) this.applyComputerCommand(c);
  }

  private applyComputerCommand(c: ComputerCommand): void {
    if (c.type === "click") this.onClick(c.point);
    else if (c.type === "scare") this.doScare();
    else this.doRelease();
  }

  private showNotice(text: string): void {
    this.notice = { text, born: this.now };
    gameAudio.buzz();
  }

  private doScare(): void {
    if (this.pauseState.paused) return;
    const g = this.ghost;
    if (g.possessed) {
      const obj = SCARE_OBJECTS.find((o) => o.id === g.possessed)!;
      const msg = scareBlockedMessage(g.ectoplasm, obj.cost, isReady(g.cooldowns, obj, this.now));
      if (msg) return this.showNotice(msg);
    }
    const out = scare(this.ghost, this.actors, this.now);
    if (!out.fired) return;
    this.scares++;
    this.ghost = out.ghost;
    const at = OBJECT_POSITIONS[this.ghost.possessed!];
    spawnBurst(this.wisps, at.x, at.y);
    this.actors = [...out.actors];
    // Light (camera flash), animation (shake/rattle + ghost flare) and sound fire together.
    const id = this.ghost.possessed!;
    this.cameras.main.flash(SIZES.scareFlashMs);
    this.scareFx.set(id, this.now);
    this.cameras.main.shake(POLISH.cameraShakeMs, POLISH.cameraShakeIntensity);
    gameAudio.stinger(id);
  }

  private doPossess(): void {
    if (this.pauseState.paused) return;
    const id = possessableObject(this.ghost);
    if (id) {
      const msg = insufficientMessage(this.ghost.ectoplasm, GHOST.possessCost);
      if (msg) return this.showNotice(msg);
      this.ghost = possess(this.ghost, id);
    }
  }

  private doRelease(): void {
    if (this.pauseState.paused) return;
    this.ghost = release(this.ghost);
  }

  private togglePause(): void {
    const was = this.pauseState.paused;
    this.pauseState = togglePause(this.pauseState, { ended: this.ended });
    this.applyPause(was);
  }

  private resume(): void {
    const was = this.pauseState.paused;
    this.pauseState = resumePause(this.pauseState);
    this.applyPause(was);
  }

  private applyPause(was: boolean): void {
    const now = this.pauseState.paused;
    if (now === was) return;
    gameAudio.setPaused(now);
    this.pauseUi?.items.forEach((o) => (o as Phaser.GameObjects.GameObject & { setVisible(v: boolean): unknown }).setVisible(now));
    this.pauseUi?.button.setEnabled(now);
    this.sideUi?.pause.text.setText(pauseButtonLabel(now));
    // Stop any in-flight flash or shake so nothing keeps animating (or fires late) behind the overlay.
    if (now) this.cameras.main.resetFX();
  }

  private buildPauseUi(): void {
    const cx = CANVAS.width / 2;
    const d = PAUSE.depth;
    const dim = this.add.graphics().setDepth(d).fillStyle(PAUSE.dimColor, PAUSE.dimAlpha).fillRect(0, 0, CANVAS.width, CANVAS.height);
    const title = this.add
      .text(cx, PAUSE.titleY, PAUSE.title, { fontFamily: FONT.family, fontSize: PAUSE.titleFontPx, color: COLORS.text, stroke: "#000000", strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(d);
    const hint = this.add.text(cx, PAUSE.hintY, PAUSE.hint, { fontFamily: FONT.family, fontSize: FONT.medium, color: COLORS.text, stroke: "#000000", strokeThickness: 3 }).setOrigin(0.5).setDepth(d);
    const button = createButton(this, pauseButtonRect(cx), PAUSE.resumeLabel, { fontPx: "20px", radius: 8, depth: d + 1, onActivate: () => this.resume() });
    const items = [dim, title, hint];
    items.forEach((o) => o.setVisible(false));
    button.setEnabled(false);
    this.pauseUi = { items, button };
  }

  private hudView() {
    const states = this.actors.map((a) => agentState(a.agent));
    return {
      agents: this.actors.map((a) => a.agent),
      ectoFlash: ectoFlashFor(this.notice, this.now, POLISH.ectoFlashSeconds),
      now: this.now,
      ectoplasm: this.ghost.ectoplasm,
      timeLeft: this.timer.timeLeft,
      muted: gameAudio.muted,
      fled: countGone(states),
      dawnWarning: inDawnWarning(this.timer.timeLeft),
    };
  }

  /** Banner queue: dawn warning once, then flee and panic banners from state changes. */
  private updateBanners(): void {
    const w = stepDawnWarning(this.dawnWarning, this.timer.timeLeft);
    this.dawnWarning = w.state;
    if (w.fire) this.banners = enqueueBanner(this.banners, "dawn60", PROGRESS.dawnWarnText);
    this.banners = tickBanners(this.banners, this.now);
    const b = currentBanner(this.banners);
    const bg = this.bannerG;
    bg.clear();
    const alpha = b ? bannerAlpha(b, this.now) : 0;
    this.bannerText.setVisible(alpha > 0);
    if (!b || alpha <= 0) return;
    this.bannerText.setText(b.text).setAlpha(alpha);
    const w2 = this.bannerText.width + PROGRESS.bannerPadX * 2;
    const h2 = this.bannerText.height + PROGRESS.bannerPadY * 2;
    const x = MANSION.width / 2 - w2 / 2;
    const y = PROGRESS.bannerY - h2 / 2;
    bg.fillStyle(PROGRESS.bannerFill, PROGRESS.bannerFillAlpha * alpha).fillRoundedRect(x, y, w2, h2, PROGRESS.bannerRadius);
    bg.lineStyle(2, PROGRESS.bannerBorder, alpha).strokeRoundedRect(x, y, w2, h2, PROGRESS.bannerRadius);
  }

  update(_time: number, delta: number): void {
    if (this.ended) return;
    if (this.pauseState.paused) {
      // Nothing advances while paused: no clock, bot, world or animation time. Only the HUD repaints (mute label).
      this.hud.update(this.hudView());
      return;
    }
    const dt = Math.min(delta / 1000, SIZES.maxFrameSeconds);
    this.now += dt;
    this.frameMs = smoothFrameMs(this.frameMs, delta);
    this.wisps.limit = budgetLimit(this.frameMs);
    updateWisps(this.wisps, dt);
    updateMotes(this.motes, dt);
    this.timer.tick(dt);
    if (this.computer) this.runComputer();

    const k = this.keys;
    const dir = k ? keyDirection(k.left.isDown || k.a.isDown, k.right.isDown || k.d.isDown, k.up.isDown || k.w.isDown, k.down.isDown || k.s.isDown) : { x: 0, y: 0 };
    if (!this.ghost.possessed && (dir.x !== 0 || dir.y !== 0)) {
      const reach = MANSION.width;
      this.driftTarget = null;
      this.ghost = drift(this.ghost, { x: this.ghost.pos.x + dir.x * reach, y: this.ghost.pos.y + dir.y * reach }, dt);
      this.ghost = { ...this.ghost, pos: clampPoint(this.ghost.pos, MANSION.width, MANSION.height) };
    } else if (this.driftTarget && !this.ghost.possessed && !this.ghost.heading) {
      this.ghost = drift(this.ghost, this.driftTarget, dt);
      if (distance(this.ghost.pos, this.driftTarget) === 0) this.driftTarget = null;
    }
    const prevHeading = this.ghost.heading;
    const next = updateWorld(this.ghost, this.actors, this.now, dt);
    this.ghost = next.ghost;
    this.actors = next.actors;
    if (headingGaveUp(prevHeading, this.ghost.heading, this.ghost.possessed, this.ghost.ectoplasm, GHOST.possessCost) && !this.driftTarget) {
      this.showNotice(TEXT.insufficient);
    }

    this.updateAudio(dt);
    this.updateOverlays();
    this.updateBanners();
    this.draw();
    this.hud.update(this.hudView());

    const outcome = nightOutcome(this.actors.map((a) => a.agent.core), this.timer);
    if (outcome !== "ongoing") {
      this.ended = true;
      gameAudio.stopHum();
      gameAudio.sting(outcome);
      const fled = countGone(this.actors.map((a) => agentState(a.agent)));
      this.scene.start("End", { outcome, stats: { secondsUsed: nightSecondsUsed(this.timer.timeLeft), fled, total: KINDS.length, scares: this.scares } });
    }
  }

  private draw(): void {
    const g = this.g;
    g.clear();
    // Objects: warm flickering light, glow when the ghost is near, shake/rattle while a scare plays.
    const glowing = new Set(glowingObjects(this.ghost));
    const flicker = candleFlicker(this.now);
    let flare = 0;
    for (const o of SCARE_OBJECTS) {
      const p = OBJECT_POSITIONS[o.id];
      const start = this.scareFx.get(o.id);
      const prog = start === undefined ? null : effectProgress(this.now, start);
      const off = prog === null ? { x: 0, y: 0 } : shakeOffset(prog);
      if (prog !== null) flare = Math.max(flare, flareEnvelope(prog));
      if (glowing.has(o.id)) g.lineStyle(SIZES.roomLineWidth, COLORS.objectGlow).strokeCircle(p.x, p.y, SIZES.glowRadius);
      drawObjectArt(g, o.id, p.x + off.x, p.y + off.y, prog, flicker, this.ghost.possessed === o.id);
    }
    for (const gl of this.glows) gl.img.setAlpha(gl.base * candleFlicker(this.now * gl.rate + gl.phase));

    // Ghost: bright when possessing, revealed by a flash or flaring; faint wisp while drifting so the player can steer.
    const shown = this.ghost.possessed !== null || ghostRevealed(this.actors, this.now) || flare > 0;
    const gp = this.ghost.pos;
    if (flare > 0) {
      g.lineStyle(SIZES.roomLineWidth * 2, FX_COLORS.flare, FX.flareAlpha * flare).strokeCircle(gp.x, gp.y, SIZES.ghostRadius + FX.flareRadius * (1 - flare));
      g.fillStyle(FX_COLORS.flare, FX.flareAlpha * flare * 0.5).fillCircle(gp.x, gp.y, SIZES.ghostRadius + FX.flareRadius * flare);
    }
    this.ghostTrail = updateGhostTrail(this.ghostTrail, gp, this.now);
    for (const m of this.ghostTrail) g.fillStyle(GHOST_TRAIL.color, GHOST_TRAIL.alpha * ghostTrailFade(m, this.now)).fillCircle(m.x, m.y, GHOST_TRAIL.radius * (0.5 + 0.5 * ghostTrailFade(m, this.now)));
    this.drawGhost(gp.x, gp.y + ghostBob(this.now), shown ? SIZES.ghostAlpha : SIZES.ghostWanderAlpha, this.ghost.possessed !== null, shown);

    // Investigators, driven by behaviourOf.
    const pills = new Map<InvestigatorKind, Rect>();
    const bodies: Rect[] = [];
    for (const a of this.actors) {
      const label = this.actorLabels.get(a.agent.kind)!;
      const b = behaviourOf(a.agent, this.now, MANSION.door);
      const trail = updateTrail(this.trails.get(a.agent.kind) ?? [], a.pos, this.now, b.action === "run-to-door");
      this.trails.set(a.agent.kind, trail);
      for (const m of trail) g.fillStyle(FX_COLORS.trail, FX.trailAlpha * trailFade(m, this.now)).fillCircle(m.x, m.y, FX.trailRadius);
      label.setVisible(b.action !== "gone");
      if (b.action === "gone") continue;
      this.drawActor(a, b);
      label.setText(`${KIND_LABELS[a.agent.kind]} ${pillWord(a.agent.kind, b.action)}`);
      pills.set(a.agent.kind, pillRect(a.pos.x, a.pos.y - LABEL_STYLE.liftPx, label.width, label.height, LABEL_STYLE.padX, LABEL_STYLE.padY));
      bodies.push({ x: a.pos.x - FX.bodyWidth / 2, y: a.pos.y - FX.bodyHeight / 2 - FX.headRadius * 2, w: FX.bodyWidth, h: FX.bodyHeight + FX.headRadius * 2 });
    }
    this.layoutLabels(pills, bodies);

    this.drawMotes();
    this.drawWisps();
    // Fog drifts by alpha only; its bands and the vignette are baked once in buildAtmosphere().
    this.fogImg.setAlpha(0.75 + 0.25 * Math.sin(this.now * FX.fogDriftHz * Math.PI * 2));
  }

  /** Draws into a throwaway Graphics and bakes it to a texture once per game. Never called per frame. */
  private bake(key: string, draw: (g: Phaser.GameObjects.Graphics) => void): void {
    if (this.textures.exists(key)) return;
    const g = this.add.graphics();
    draw(g);
    g.generateTexture(key, MANSION.width, MANSION.height);
    g.destroy();
  }

  /** Edge fog and vignette, baked to textures once. Fog drifts by alpha only. Depth sits under labels and the HUD strip. */
  private buildAtmosphere(): void {
    const bands = (g: Phaser.GameObjects.Graphics, color: number, alpha: number, steps: number, band: number) => {
      g.fillStyle(color, alpha / steps);
      for (let i = 1; i <= steps; i++) {
        const w = (band * i) / steps;
        g.fillRect(0, 0, w, MANSION.height);
        g.fillRect(MANSION.width - w, 0, w, MANSION.height);
        g.fillRect(w, 0, MANSION.width - 2 * w, w);
        g.fillRect(w, MANSION.height - w, MANSION.width - 2 * w, w);
      }
    };
    this.bake("mansion-fog", (g) => bands(g, FX_COLORS.fog, FX.fogAlpha, FX.fogSteps, FX.fogBand));
    this.bake("mansion-vignette", (g) => bands(g, POLISH_COLORS.vignette, POLISH.vignetteAlpha, POLISH.vignetteSteps, POLISH.vignetteBand));
    this.fogImg = this.add.image(0, 0, "mansion-fog").setOrigin(0, 0).setDepth(0.6);
    this.add.image(0, 0, "mansion-vignette").setOrigin(0, 0).setDepth(0.7);
  }

  /** Ectoplasm wisps: update the pool, adapt its cap to frame cost, draw live ones into the shared Graphics. */
  private drawWisps(): void {
    const g = this.g;
    for (const w of this.wisps.wisps) {
      if (!w.active || w.y < 0 || w.y > MANSION.height) continue;
      const f = wispFade(w);
      g.fillStyle(WISPS.color, WISPS.alpha * f * 0.5).fillCircle(w.x, w.y, WISPS.radius * 2);
      g.fillStyle(WISPS.coreColor, WISPS.alpha * f).fillCircle(w.x, w.y, WISPS.radius * (0.6 + 0.4 * f));
    }
  }

  private drawMotes(): void {
    const g = this.g;
    for (const m of this.motes) {
      g.fillStyle(MOTES.color, MOTES.alpha * moteTwinkle(m, this.now)).fillRect(m.x - MOTES.radius, m.y - MOTES.radius, MOTES.radius * 2, MOTES.radius * 2);
    }
  }

  /** Places investigator pills clear of each other and hides object labels that collide or are possessed. */
  private layoutLabels(pills: Map<InvestigatorKind, Rect>, bodies: Rect[]): void {
    const kinds = KINDS.filter((k) => pills.has(k));
    const bounds: Rect = { x: 0, y: 0, w: MANSION.width, h: MANSION.height };
    const ids = SCARE_OBJECTS.map((o) => o.id);
    const objRects: Rect[] = ids.map((id) => {
      const t = this.objectLabels.get(id)!;
      return { x: t.x - t.width / 2, y: t.y, w: t.width, h: t.height };
    });
    const out = resolveLabels(
      kinds.map((k) => pills.get(k)!),
      objRects,
      bodies,
      ids.map((id) => this.ghost.possessed === id),
      bounds,
      LABEL_STYLE.gap,
    );
    ids.forEach((id, i) => this.objectLabels.get(id)!.setVisible(!out.hiddenObjects[i]));
    const lg = this.labelG;
    lg.clear();
    kinds.forEach((k, i) => {
      const r = clampRect(out.investigators[i]!, bounds);
      lg.fillStyle(LABEL_STYLE.fill, LABEL_STYLE.fillAlpha).fillRoundedRect(r.x, r.y, r.w, r.h, LABEL_STYLE.radius);
      lg.lineStyle(1, LABEL_STYLE.border, 0.9).strokeRoundedRect(r.x, r.y, r.w, r.h, LABEL_STYLE.radius);
      this.actorLabels.get(k)!.setPosition(r.x + r.w / 2, r.y + r.h / 2);
    });
  }

  /** Sheet ghost: rounded head, straight sides, wavy hem, two eyes. Glows while possessing. */
  private drawGhost(x: number, y: number, alpha: number, possessing: boolean, revealed: boolean): void {
    const g = this.g;
    // Always-visible soft glow: wider and warmer-white when possessing, tighter and bluer while wandering.
    const scale = possessing ? GHOST_GLOW.possessScale : revealed ? GHOST_GLOW.revealedScale : GHOST_GLOW.wanderScale;
    const color = revealed || possessing ? GHOST_GLOW.color : GHOST_GLOW.wanderColor;
    for (const l of GHOST_GLOW.layers) g.fillStyle(color, l.a).fillCircle(x, y, GHOST_GLOW.baseRadius * l.r * scale);
    const w = POLISH.ghostBodyWidth;
    const h = POLISH.ghostBodyHeight;
    if (possessing) g.fillStyle(POLISH_COLORS.possessGlow, POLISH.possessGlowAlpha).fillCircle(x, y, POLISH.possessGlowRadius);
    const top = y - h / 2;
    g.fillStyle(COLORS.ghost, alpha).fillCircle(x, top + w / 2, w / 2).fillRect(x - w / 2, top + w / 2, w, h - w / 2 - w / (POLISH.ghostHemWaves * 2));
    const n = POLISH.ghostHemWaves;
    const r = w / (n * 2);
    for (let i = 0; i < n; i++) g.fillCircle(x - w / 2 + r + i * r * 2, y + h / 2 - r, r);
    g.fillStyle(POLISH_COLORS.ghostEye, alpha).fillCircle(x - POLISH.ghostEyeGap / 2 - 1, top + w / 2, POLISH.ghostEyeRadius).fillCircle(x + POLISH.ghostEyeGap / 2 + 1, top + w / 2, POLISH.ghostEyeRadius);
  }

  /** Failure notice above the ghost and investigator barks on state changes. */
  private updateOverlays(): void {
    const n = this.notice;
    const f = n ? noticeFade(this.now, n.born) : 0;
    this.noticeText.setVisible(f > 0);
    if (n && f > 0) {
      const gp = this.ghost.pos;
      this.noticeText.setText(n.text).setAlpha(f).setPosition(gp.x, gp.y - POLISH.noticeLiftPx - (1 - f) * POLISH.noticeRisepx);
    }
    for (const a of this.actors) {
      const kind = a.agent.kind;
      const st = agentState(a.agent);
      const prev = this.lastState.get(kind);
      this.lastState.set(kind, st);
      if (prev !== undefined) {
        const gone = countGone(this.actors.map((x) => agentState(x.agent)));
        const banner = bannerForTransition(kind, prev, st, gone, KINDS.length);
        if (banner) this.banners = enqueueBanner(this.banners, banner.key, banner.text);
        const line = barkFor(kind, prev as typeof st, st);
        if (line) this.barks.set(kind, { text: line, born: this.now });
      }
      const bark = this.barks.get(kind);
      const bf = bark ? noticeFade(this.now, bark.born, POLISH.barkSeconds) : 0;
      const t = this.barkTexts.get(kind)!;
      t.setVisible(bf > 0 && st !== "gone");
      if (bark && bf > 0) t.setText(bark.text).setAlpha(Math.min(1, bf * 2)).setPosition(a.pos.x, a.pos.y - FX.bodyHeight - POLISH.barkLiftPx);
    }
  }

  private drawActor(a: Actor, b: Behaviour): void {
    const g = this.g;
    const kind = a.agent.kind;
    const look = ACTOR_LOOK[kind];
    const dir = facingFor(a.pos.x - (this.lastX.get(kind) ?? a.pos.x), this.facing.get(kind) ?? 1);
    this.facing.set(kind, dir);
    this.lastX.set(kind, a.pos.x);

    let x = a.pos.x;
    let y = a.pos.y + walkBob(this.now, b.speed);
    if (b.action === "back-away") x -= dir * FX.leanPx;
    if (b.action === "run-to-door") x += dir * FX.leanPx;
    if (b.action === "freeze") x += Math.sin(this.now * FX.shakeHz) * FX.trembleAmplitude;

    if (b.action === "walk-to-scare" && b.target) this.drawPath(a.pos, b.target);

    const w = FX.bodyWidth;
    const h = FX.bodyHeight;
    const headY = y - h / 2 - FX.headRadius / 2;
    g.fillStyle(0x000000, FIGURE.shadowAlpha).fillEllipse(x, y + h / 2, w * 1.3, 6);
    g.fillStyle(look.coat).fillRect(x - w / 2, y - h / 2, w, h);
    g.fillStyle(look.accent).fillRect(x - w / 2, y - h / 8, w, h / 6);
    g.lineStyle(1.5, FIGURE.outline, 0.9).strokeRect(x - w / 2, y - h / 2, w, h);
    if (kind === "medium") {
      // Shawl: a draped triangle over the shoulders with a fringed hem.
      const d = FIGURE.shawl.drop;
      g.fillStyle(FIGURE.shawl.base).fillTriangle(x - w / 2 - 3, y - h / 2 + 1, x + w / 2 + 3, y - h / 2 + 1, x, y - h / 2 + d + 6);
      g.lineStyle(1.5, FIGURE.shawl.fringe, 0.95).lineBetween(x - w / 2 - 3, y - h / 2 + 1, x, y - h / 2 + d + 6).lineBetween(x + w / 2 + 3, y - h / 2 + 1, x, y - h / 2 + d + 6);
    }
    if (kind === "skeptic") {
      // Notebook held at the side, with ruled lines and a pencil.
      const n = FIGURE.notebook;
      const nx = x - dir * (w / 2 + 1) - n.w / 2;
      g.fillStyle(n.paper).fillRect(nx, y - n.h / 2, n.w, n.h);
      g.lineStyle(1, FIGURE.outline, 0.9).strokeRect(nx, y - n.h / 2, n.w, n.h);
      g.lineStyle(1, n.ruling).lineBetween(nx + 1.5, y - 2, nx + n.w - 1.5, y - 2).lineBetween(nx + 1.5, y + 1, nx + n.w - 1.5, y + 1).lineBetween(nx + 1.5, y + 4, nx + n.w - 1.5, y + 4);
      g.lineStyle(2, n.pencil).lineBetween(nx + n.w - 1, y - n.h / 2 - 2, nx + n.w - 1, y - n.h / 2 + 3);
    }
    g.fillStyle(FIGURE.skin).fillCircle(x, headY, FX.headRadius);
    g.lineStyle(FIGURE.headRingWidth, STATE_COLORS[agentState(a.agent)]).strokeCircle(x, headY, FX.headRadius);

    if (b.action === "pause" && kind === "medium") {
      const pulse = 0.5 + 0.5 * Math.sin(this.now * FX.senseRingHz * Math.PI * 2);
      g.lineStyle(SIZES.roomLineWidth, FX_COLORS.sense, 0.4 + 0.5 * pulse).strokeCircle(a.pos.x, a.pos.y, FX.senseRingRadius * (0.7 + 0.3 * pulse));
      g.lineStyle(SIZES.roomLineWidth, look.accent)
        .lineBetween(x - w / 2, y - h / 4, x - w / 2 - 3, y - h / 2 - FX.armLength)
        .lineBetween(x + w / 2, y - h / 4, x + w / 2 + 3, y - h / 2 - FX.armLength);
    }
    if (kind === "photographer") {
      const raised = b.action === "pause";
      const cy = raised ? y - h / 2 : y;
      const c = FIGURE.camera;
      const cx0 = x + dir * (w / 2) - (dir < 0 ? c.w : 0);
      g.lineStyle(1, FIGURE.camera.strap, 0.9).lineBetween(x - dir * (w / 2 - 2), y - h / 2, cx0 + c.w / 2, cy - c.h / 2);
      g.fillStyle(c.body).fillRect(cx0, cy - c.h / 2, c.w, c.h);
      g.lineStyle(1, look.accent).strokeRect(cx0, cy - c.h / 2, c.w, c.h);
      g.fillStyle(c.lens).fillCircle(cx0 + c.w / 2, cy, 3).fillStyle(look.accent).fillRect(cx0 + 2, cy - c.h / 2 - 2, 4, 2);
      if (flashRevealsGhost(a.agent, this.now)) {
        const k = Math.max(0, (a.agent.flashUntil - this.now) / PHOTOGRAPHER.flashSeconds);
        g.fillStyle(FX_COLORS.flash, Math.min(1, k) * FX.flashAlpha).fillCircle(x + dir * w, cy, FX.flashBurstRadius * Math.min(1, k));
      }
    }
  }

  private drawPath(from: Point, to: Point): void {
    const d = distance(from, to);
    const n = Math.floor(d / FX.pathDotGap);
    for (let i = 1; i <= n; i++) {
      const t = (i * FX.pathDotGap) / d;
      this.g.fillStyle(FX_COLORS.path, FX.pathAlpha).fillCircle(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, FX.pathDotRadius);
    }
  }

  /** Footsteps for walking investigators and a scream when one starts fleeing. */
  private updateAudio(dt: number): void {
    for (const a of this.actors) {
      const kind = a.agent.kind;
      const b = behaviourOf(a.agent, this.now, MANSION.door);
      if (b.action === "gone") continue;
      const r = advanceStride(this.stride.get(kind) ?? 0, b.speed, dt);
      this.stride.set(kind, r.acc);
      if (r.steps > 0) gameAudio.footstep();
      if (agentState(a.agent) === "fleeing" && !this.wasFleeing.has(kind)) {
        this.wasFleeing.add(kind);
        gameAudio.scream();
      }
    }
  }
}
