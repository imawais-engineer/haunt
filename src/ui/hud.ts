import Phaser from "phaser";
import { ECTOPLASM, GHOST, type InvestigatorKind } from "../core/balance";
import { stateWord } from "../game/pillWords";
import { agentState, type Agent } from "../core/investigator";
import { dawnProgress, formatClock } from "../game/dawn";
import { ectoplasmLabel, isLowEcto, lowPulse, tickPosition } from "../game/effects";
import { CANVAS, COLORS, FONT, HUD, HUD_HEIGHT, HUD_STYLE, KIND_LABELS, POLISH, POLISH_COLORS, PROGRESS, STATE_COLORS } from "../game/presentation";
import { fledRect, hudButtonRects } from "../game/layout";
import { fledText } from "../game/progress";
import { createButton } from "./button";
import { MANSION, SANITY } from "../core/balance";

/** Blends two 0xRRGGBB colours numerically, with no Color objects allocated. */
export function lerpColor(a: number, b: number, t: number): number {
  const ch = (shift: number) => Math.round(((a >> shift) & 0xff) * (1 - t) + ((b >> shift) & 0xff) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

export interface HudView {
  readonly agents: readonly Agent[];
  readonly ectoplasm: number;
  readonly timeLeft: number;
  readonly muted: boolean;
  /** 0..1 red flash strength on the ectoplasm bar. */
  readonly ectoFlash: number;
  /** Scene time in seconds, drives the low-ectoplasm pulse. */
  readonly now: number;
  /** Investigators that have fled the house. */
  readonly fled: number;
  /** True once the clock is inside the dawn warning window. */
  readonly dawnWarning: boolean;
}

export interface HudHandlers {
  readonly onScare: () => void;
  readonly onRelease: () => void;
  readonly onMute: () => void;
}

const TOP = MANSION.height;

/** Always-visible HUD strip under the mansion: dawn sky, sanity bars, ectoplasm, buttons. */
export class Hud {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly clock: Phaser.GameObjects.Text;
  private readonly fledLabel: Phaser.GameObjects.Text;
  private readonly labels = new Map<InvestigatorKind, Phaser.GameObjects.Text>();
  private readonly ectoLabel: Phaser.GameObjects.Text;
  private readonly muteLabel: Phaser.GameObjects.Text;
  private readonly tickCaption: Phaser.GameObjects.Text;
  private readonly lowLabel: Phaser.GameObjects.Text;
  private warnShown = false;
  private lowShown = false;
  private readonly barValues = new Map<string, Phaser.GameObjects.Text>();

  private readonly total: number;

  constructor(private readonly scene: Phaser.Scene, kinds: readonly InvestigatorKind[], handlers: HudHandlers) {
    this.g = scene.add.graphics();
    const style = { fontFamily: FONT.family, fontSize: FONT.small, color: COLORS.text, stroke: HUD_STYLE.strokeText, strokeThickness: HUD_STYLE.strokeWidth };
    this.clock = scene.add
      .text(CANVAS.width - HUD.pad, TOP + HUD.rowClock, "", { ...style, fontSize: HUD.clockFontPx, color: PROGRESS.clockColor, strokeThickness: PROGRESS.clockStrokeWidth })
      .setOrigin(1, 0);
    const fr = fledRect();
    this.fledLabel = scene.add.text(fr.x + fr.w, fr.y, fledText(0, kinds.length), { ...style, fontSize: HUD.fledFontPx, strokeThickness: HUD_STYLE.strokeWidth }).setOrigin(1, 0);
    this.total = kinds.length;
    kinds.forEach((kind, i) => {
      const x = HUD.pad + i * (HUD.barWidth + HUD.barGap);
      this.labels.set(kind, scene.add.text(x + POLISH.portraitRadius * 2 + POLISH.portraitGap, TOP + HUD.rowLabels, KIND_LABELS[kind], style));
    });
    const ectoX = HUD.pad + kinds.length * (HUD.barWidth + HUD.barGap);
    this.ectoLabel = scene.add.text(ectoX, TOP + HUD.rowLabels, "Ectoplasm", style);
    const small = { ...style, fontSize: "10px", strokeThickness: 2 };
    this.tickCaption = scene.add.text(0, TOP + HUD.rowBars - 5, HUD_STYLE.tickCaption, { ...small, color: "#ffffff" }).setOrigin(0.5, 1);
    this.lowLabel = scene.add.text(ectoX + HUD.barWidth, TOP + HUD.rowBars - 5, "LOW", { ...small, fontSize: "12px", color: HUD_STYLE.lowText }).setOrigin(1, 1).setVisible(false);
    for (const kind of kinds) this.barValues.set(kind, scene.add.text(x0(kinds, kind), TOP + HUD.rowBars + HUD.barHeight / 2, "", small).setOrigin(0.5));
    this.barValues.set("ecto", scene.add.text(ectoX + HUD.barWidth / 2, TOP + HUD.rowBars + HUD.barHeight / 2, "", small).setOrigin(0.5));
    const r = hudButtonRects();
    const opts = { fontPx: HUD.buttonFontPx };
    this.muteLabel = createButton(scene, r.mute, "Mute (M)", { ...opts, onActivate: handlers.onMute }).text;
    createButton(scene, r.scare, "Scare (Space)", { ...opts, onActivate: handlers.onScare });
    createButton(scene, r.release, "Release (R)", { ...opts, onActivate: handlers.onRelease });
  }

  update(view: HudView): void {
    const g = this.g;
    g.clear();
    g.fillStyle(COLORS.hudPanel).fillRect(0, TOP, CANVAS.width, HUD_HEIGHT);

    // Dawn sky strip: night blends to dawn, sun marker travels left to right.
    const p = dawnProgress(view.timeLeft);
    const c = lerpColor(COLORS.skyNight, COLORS.skyDawn, p);
    const skyW = CANVAS.width - HUD.pad * 2;
    g.fillStyle(c).fillRect(HUD.pad, TOP + HUD.rowSky, skyW, HUD.skyHeight);
    g.fillStyle(COLORS.sun).fillCircle(HUD.pad + skyW * p, TOP + HUD.rowSky + HUD.skyHeight / 2, HUD.sunRadius);
    this.muteLabel.setText(view.muted ? "Unmute (M)" : "Mute (M)");
    this.clock.setText(`Dawn ${formatClock(view.timeLeft)}`);
    if (view.dawnWarning !== this.warnShown) {
      this.warnShown = view.dawnWarning;
      this.clock.setColor(view.dawnWarning ? PROGRESS.clockWarnColor : PROGRESS.clockColor);
    }
    this.fledLabel.setText(fledText(view.fled, this.total));

    view.agents.forEach((agent, i) => {
      const x = HUD.pad + i * (HUD.barWidth + HUD.barGap);
      const state = agentState(agent);
      const tint = STATE_COLORS[state === "gone" ? "fleeing" : state];
      this.bar(x, agent.core.sanity / SANITY.max, tint);
      this.numberPill(x + HUD.barWidth / 2);
      this.barValues.get(agent.kind)?.setText(`${Math.ceil(agent.core.sanity)} / ${SANITY.max}`);
      g.fillStyle(POLISH_COLORS.portraitSkin, state === "gone" ? 0.3 : 1).fillCircle(x + POLISH.portraitRadius, TOP + HUD.rowLabels + 8, POLISH.portraitRadius);
      g.fillStyle(tint, state === "gone" ? 0.3 : 0.55).fillCircle(x + POLISH.portraitRadius, TOP + HUD.rowLabels + 8, POLISH.portraitRadius);
      g.fillStyle(POLISH_COLORS.ghostEye).fillCircle(x + POLISH.portraitRadius - 2.5, TOP + HUD.rowLabels + 6.5, 1.2).fillCircle(x + POLISH.portraitRadius + 2.5, TOP + HUD.rowLabels + 6.5, 1.2);
      this.labels.get(agent.kind)?.setText(`${KIND_LABELS[agent.kind]}\n${stateWord(agent.kind, state)}`);
    });
    const ectoX = HUD.pad + view.agents.length * (HUD.barWidth + HUD.barGap);
    const low = isLowEcto(view.ectoplasm, GHOST.possessCost);
    const pulse = lowPulse(view.now);
    this.bar(ectoX, view.ectoplasm / ECTOPLASM.max, low ? (pulse > 0.5 ? HUD_STYLE.lowColor : HUD_STYLE.lowColorAlt) : COLORS.ectoplasm);
    if (view.ectoFlash > 0) g.fillStyle(POLISH_COLORS.noticeBar, view.ectoFlash).fillRect(ectoX, TOP + HUD.rowBars, HUD.barWidth, HUD.barHeight);
    if (low) g.lineStyle(HUD_STYLE.borderWidth + 1, HUD_STYLE.lowColor, 0.4 + 0.6 * pulse).strokeRect(ectoX - 3, TOP + HUD.rowBars - 3, HUD.barWidth + 6, HUD.barHeight + 6);
    // Tick marking the possess cost on the bar, with a caption above it.
    const tickX = tickPosition(ectoX, HUD.barWidth, GHOST.possessCost, ECTOPLASM.max);
    g.fillStyle(POLISH_COLORS.tick).fillRect(tickX - POLISH.tickWidth / 2, TOP + HUD.rowBars - 4, POLISH.tickWidth, HUD.barHeight + 8);
    g.fillTriangle(tickX - 4, TOP + HUD.rowBars - 8, tickX + 4, TOP + HUD.rowBars - 8, tickX, TOP + HUD.rowBars - 3);
    this.tickCaption.setX(tickX).setY(TOP + HUD.rowBars - 8);
    this.lowLabel.setVisible(low).setAlpha(0.5 + 0.5 * pulse);
    this.numberPill(ectoX + HUD.barWidth / 2);
    this.barValues.get("ecto")?.setText(`${Math.floor(view.ectoplasm)} / ${ECTOPLASM.max}`);
    this.ectoLabel.setText(ectoplasmLabel(view.ectoplasm, GHOST.possessCost));
    if (low !== this.lowShown) {
      this.lowShown = low;
      this.ectoLabel.setColor(low ? HUD_STYLE.lowText : COLORS.text);
    }
  }

  /** Dark pill behind a bar number so it reads on any bar colour. */
  private numberPill(cx: number): void {
    const p = HUD_STYLE.numberPill;
    const y = TOP + HUD.rowBars + (HUD.barHeight - p.h) / 2;
    this.g.fillStyle(p.fill, p.alpha).fillRoundedRect(cx - p.w / 2, y, p.w, p.h, p.radius);
    this.g.lineStyle(1, p.border, 0.7).strokeRoundedRect(cx - p.w / 2, y, p.w, p.h, p.radius);
  }

  private bar(x: number, fraction: number, color: number): void {
    const y = TOP + HUD.rowBars;
    const w = HUD.barWidth * Math.min(1, Math.max(0, fraction));
    this.g.fillStyle(COLORS.barBack).fillRect(x, y, HUD.barWidth, HUD.barHeight);
    this.g.fillStyle(color).fillRect(x, y, w, HUD.barHeight);
    this.g.fillStyle(HUD_STYLE.highlight, HUD_STYLE.highlightAlpha).fillRect(x, y, w, HUD.barHeight / 3);
    this.g.lineStyle(HUD_STYLE.borderWidth, HUD_STYLE.border).strokeRect(x, y, HUD.barWidth, HUD.barHeight);
  }
}

function x0(kinds: readonly InvestigatorKind[], kind: InvestigatorKind): number {
  return HUD.pad + kinds.indexOf(kind) * (HUD.barWidth + HUD.barGap) + HUD.barWidth / 2;
}
