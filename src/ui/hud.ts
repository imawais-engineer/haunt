import Phaser from "phaser";
import { ECTOPLASM, GHOST, type InvestigatorKind } from "../core/balance";
import { stateWord } from "../game/pillWords";
import { agentState, type Agent } from "../core/investigator";
import { dawnProgress, formatClock } from "../game/dawn";
import { ectoplasmLabel, isLowEcto, lowPulse, tickPosition } from "../game/effects";
import { CANVAS, COLORS, FONT, HUD, HUD_HEIGHT, HUD_STYLE, KIND_LABELS, POLISH, POLISH_COLORS, STATE_COLORS } from "../game/presentation";
import { MANSION, SANITY } from "../core/balance";

export interface HudView {
  readonly agents: readonly Agent[];
  readonly ectoplasm: number;
  readonly timeLeft: number;
  readonly muted: boolean;
  /** 0..1 red flash strength on the ectoplasm bar. */
  readonly ectoFlash: number;
  /** Scene time in seconds, drives the low-ectoplasm pulse. */
  readonly now: number;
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
  private readonly labels = new Map<InvestigatorKind, Phaser.GameObjects.Text>();
  private readonly ectoLabel: Phaser.GameObjects.Text;
  private readonly muteLabel: Phaser.GameObjects.Text;
  private readonly tickCaption: Phaser.GameObjects.Text;
  private readonly lowLabel: Phaser.GameObjects.Text;
  private readonly barValues = new Map<string, Phaser.GameObjects.Text>();

  constructor(private readonly scene: Phaser.Scene, kinds: readonly InvestigatorKind[], handlers: HudHandlers) {
    this.g = scene.add.graphics();
    const style = { fontFamily: FONT.family, fontSize: FONT.small, color: COLORS.text, stroke: HUD_STYLE.strokeText, strokeThickness: HUD_STYLE.strokeWidth };
    this.clock = scene.add.text(CANVAS.width - HUD.pad, TOP + HUD.rowSky, "", style).setOrigin(1, 0);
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
    const bx = CANVAS.width - HUD.pad - HUD.buttonWidth * 2 - HUD.buttonGap;
    const by = TOP + HUD.rowBars;
    this.muteLabel = this.button(bx - HUD.muteButtonWidth - HUD.buttonGap, by, "Mute (M)", handlers.onMute, HUD.muteButtonWidth);
    this.button(bx, by, "Scare (Space)", handlers.onScare);
    this.button(bx + HUD.buttonWidth + HUD.buttonGap, by, "Release (R)", handlers.onRelease);
  }

  private button(x: number, y: number, label: string, onClick: () => void, width: number = HUD.buttonWidth): Phaser.GameObjects.Text {
    const face = this.scene.add.graphics();
    const paint = (fill: number, border: number): void => {
      face.clear();
      face.fillStyle(fill).fillRoundedRect(x, y, width, HUD.buttonHeight, 6);
      face.fillStyle(HUD_STYLE.highlight, HUD_STYLE.highlightAlpha).fillRoundedRect(x + 2, y + 2, width - 4, HUD.buttonHeight / 2 - 2, 4);
      face.lineStyle(HUD_STYLE.borderWidth, border).strokeRoundedRect(x, y, width, HUD.buttonHeight, 6);
    };
    paint(COLORS.button, HUD_STYLE.buttonBorder);
    const box = this.scene.add.zone(x, y, width, HUD.buttonHeight).setOrigin(0).setInteractive({ useHandCursor: true });
    const text = this.scene.add
      .text(x + width / 2, y + HUD.buttonHeight / 2, label, {
        fontFamily: FONT.family,
        fontSize: FONT.small,
        color: COLORS.buttonText,
        stroke: HUD_STYLE.strokeText,
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    box.on("pointerover", () => paint(HUD_STYLE.buttonHover, HUD_STYLE.buttonBorderHover));
    box.on("pointerout", () => paint(COLORS.button, HUD_STYLE.buttonBorder));
    box.on("pointerup", () => paint(HUD_STYLE.buttonHover, HUD_STYLE.buttonBorderHover));
    box.on("pointerdown", (_p: unknown, _x: unknown, _y: unknown, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      paint(HUD_STYLE.buttonDown, HUD_STYLE.buttonBorderHover);
      onClick();
    });
    return text;
  }

  update(view: HudView): void {
    const g = this.g;
    g.clear();
    g.fillStyle(COLORS.hudPanel).fillRect(0, TOP, CANVAS.width, HUD_HEIGHT);

    // Dawn sky strip: night blends to dawn, sun marker travels left to right.
    const p = dawnProgress(view.timeLeft);
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(COLORS.skyNight),
      Phaser.Display.Color.ValueToColor(COLORS.skyDawn),
      1,
      p,
    );
    const skyW = CANVAS.width - HUD.pad * 2;
    g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b)).fillRect(HUD.pad, TOP + HUD.rowSky, skyW, HUD.skyHeight);
    g.fillStyle(COLORS.sun).fillCircle(HUD.pad + skyW * p, TOP + HUD.rowSky + HUD.skyHeight / 2, HUD.sunRadius);
    this.muteLabel.setText(view.muted ? "Unmute (M)" : "Mute (M)");
    this.clock.setText(`Dawn ${formatClock(view.timeLeft)}`);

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
    this.ectoLabel.setText(ectoplasmLabel(view.ectoplasm, GHOST.possessCost)).setColor(low ? HUD_STYLE.lowText : COLORS.text);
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
