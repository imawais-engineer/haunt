import Phaser from "phaser";
import type { NightOutcome } from "../../core/night";
import { createButton } from "../../ui/button";
import { candleFlicker, ghostBob } from "../effects";
import { bindRestart } from "../input";
import { endButtonRect } from "../layout";
import { normalizeStats, statsLine, type EndStats } from "../progress";
import { drawCandle, drawFogBands, drawGhostSilhouette, drawGradient } from "./backdrop";
import { CANVAS, COLORS, END, FAINT_FOG, FONT, FX_COLORS, POLISH_COLORS, SCREEN, TEXT } from "../presentation";

export class EndScene extends Phaser.Scene {
  private outcome: NightOutcome = "lose";
  private stats: EndStats | null = null;
  private motif!: Phaser.GameObjects.Graphics;
  private t = 0;

  constructor() {
    super("End");
  }

  init(data: { outcome?: NightOutcome; stats?: unknown }): void {
    this.outcome = data?.outcome ?? "lose";
    this.stats = normalizeStats(data?.stats);
  }

  create(): void {
    const won = this.outcome === "win";
    const cx = CANVAS.width / 2;
    this.t = 0;
    const bg = this.add.graphics();
    if (won) drawGradient(bg, POLISH_COLORS.endWinTop, POLISH_COLORS.endWinBottom);
    else {
      drawGradient(bg, POLISH_COLORS.endLoseTop, POLISH_COLORS.endLoseBottom);
      drawFogBands(bg, 0, FX_COLORS.fog, FAINT_FOG * 2);
    }
    this.motif = this.add.graphics();
    this.add
      .text(cx, SCREEN.titleY, won ? TEXT.win : TEXT.lose, {
        fontFamily: FONT.family,
        fontSize: FONT.large,
        color: won ? COLORS.win : COLORS.lose,
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    if (this.stats) this.pill(cx, END.statsY, statsLine(this.stats), END.statsFontPx);
    this.pill(cx, SCREEN.hintY, TEXT.restartHint, FONT.medium);
    const restart = bindRestart(this.input, () => this.scene.start("Mansion", { computer: false }));
    createButton(this, endButtonRect(cx), END.buttonLabel, { fontPx: END.buttonFontPx, radius: 8, onActivate: restart });
  }

  /** Text on an opaque dark pill so it reads on both the orange win and the dark lose gradients. */
  private pill(cx: number, cy: number, text: string, fontPx: string): void {
    const t = this.add.text(cx, cy, text, { fontFamily: FONT.family, fontSize: fontPx, color: END.pillText }).setOrigin(0.5).setDepth(1);
    const w = t.width + END.pillPadX * 2;
    const h = t.height + END.pillPadY * 2;
    this.add
      .graphics()
      .fillStyle(END.pillFill, END.pillFillAlpha)
      .fillRoundedRect(cx - w / 2, cy - h / 2, w, h, END.pillRadius)
      .lineStyle(2, END.pillBorder)
      .strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, END.pillRadius);
  }

  update(_time: number, delta: number): void {
    this.t += delta / 1000;
    const g = this.motif;
    g.clear();
    drawGhostSilhouette(g, END.motifGhostX, END.motifGhostY + ghostBob(this.t) * 3, END.motifGhostScale, END.motifGhostAlpha, POLISH_COLORS.titleGlow, 0.1);
    drawCandle(g, END.motifCandleX, END.motifCandleBaseY, candleFlicker(this.t));
  }
}
