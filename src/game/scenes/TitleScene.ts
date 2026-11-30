import Phaser from "phaser";
import { candleFlicker, ghostBob } from "../effects";
import { titleButtonRects, titleChoiceAt, titleChoiceForKey, type TitleChoice } from "../title";
import { CANVAS, COLORS, TITLE_BUTTONS, FAINT_FOG, FONT, FX_COLORS, POLISH, POLISH_COLORS, SCREEN, TEXT } from "../presentation";
import { drawFogBands, drawGradient } from "./backdrop";

export class TitleScene extends Phaser.Scene {
  private fx!: Phaser.GameObjects.Graphics;
  private t = 0;

  constructor() {
    super("Title");
  }

  create(): void {
    const cx = CANVAS.width / 2;
    drawGradient(this.add.graphics(), POLISH_COLORS.titleTop, POLISH_COLORS.titleBottom);
    this.fx = this.add.graphics();
    this.t = 0;
    this.add.text(cx, SCREEN.titleY, TEXT.title, { fontFamily: FONT.family, fontSize: FONT.title, color: COLORS.text, stroke: "#b8f2ff", strokeThickness: 2, shadow: { color: "#b8f2ff", blur: 18, fill: true } }).setOrigin(0.5);
    this.add
      .text(cx, SCREEN.subtitleY, TEXT.instructions, {
        fontFamily: FONT.family,
        fontSize: FONT.medium,
        color: COLORS.text,
        align: "center",
        wordWrap: { width: SCREEN.wrapWidth },
      })
      .setOrigin(0.5);
    this.add.text(cx, SCREEN.hintY, TEXT.startHint + "\n" + TITLE_BUTTONS.hint, { fontFamily: FONT.family, fontSize: FONT.medium, color: COLORS.roomLabel }).setOrigin(0.5);
    const rects = titleButtonRects(cx);
    const face = this.add.graphics();
    const B = TITLE_BUTTONS;
    (["play", "demo"] as const).forEach((choice) => {
      const r = rects[choice];
      const isPlay = choice === "play";
      face.fillStyle(isPlay ? B.fillDefault : B.fill).fillRoundedRect(r.x, r.y, r.w, r.h, B.radius);
      face.lineStyle(2, isPlay ? B.borderDefault : B.border).strokeRoundedRect(r.x, r.y, r.w, r.h, B.radius);
      this.add.text(r.x + r.w / 2, r.y + r.h / 2, isPlay ? B.playLabel : B.demoLabel, { fontFamily: FONT.family, fontSize: B.fontPx, color: COLORS.buttonText }).setOrigin(0.5);
    });
    let started = false;
    const onKey = (e: KeyboardEvent) => {
      const choice = titleChoiceForKey(e.key);
      if (choice) start(choice);
    };
    const start = (choice: TitleChoice) => {
      if (started) return;
      started = true;
      this.input.keyboard?.off("keydown", onKey);
      this.scene.start("Mansion", { computer: choice === "demo" });
    };
    this.input.once("pointerdown", (p: Phaser.Input.Pointer) => start(titleChoiceAt(cx, p.worldX, p.worldY)));
    this.input.keyboard?.on("keydown", onKey);
  }

  update(_time: number, delta: number): void {
    this.t += delta / 1000;
    const g = this.fx;
    g.clear();
    const gx = CANVAS.width - POLISH.titleGhostX;
    const gy = POLISH.titleGhostY + ghostBob(this.t) * 3;
    const k = POLISH.titleGhostScale;
    // Ghost silhouette behind the title.
    g.fillStyle(POLISH_COLORS.titleGlow, POLISH.titleGlowAlpha).fillCircle(gx, gy, 14 * k);
    g.fillStyle(COLORS.ghost, POLISH.titleGhostAlpha).fillCircle(gx, gy - 6 * k, 9 * k).fillRect(gx - 9 * k, gy - 6 * k, 18 * k, 14 * k);
    for (let i = 0; i < POLISH.ghostHemWaves; i++) g.fillCircle(gx - 9 * k + 2.25 * k + i * 4.5 * k, gy + 8 * k, 2.25 * k);
    drawFogBands(g, this.t, FX_COLORS.fog, FAINT_FOG);
    // Flickering candle.
    const f = candleFlicker(this.t);
    const bx = POLISH.candleX;
    const by = POLISH.candleBaseY;
    g.fillStyle(FX_COLORS.candle, POLISH.candleGlowAlpha * f).fillCircle(bx, by - POLISH.candleHeight, POLISH.candleGlowRadius);
    g.fillStyle(POLISH_COLORS.candleBody).fillRect(bx - POLISH.candleWidth / 2, by - POLISH.candleHeight, POLISH.candleWidth, POLISH.candleHeight);
    g.fillStyle(FX_COLORS.candle).fillCircle(bx, by - POLISH.candleHeight - POLISH.candleFlameRadius, POLISH.candleFlameRadius * f);
  }
}
