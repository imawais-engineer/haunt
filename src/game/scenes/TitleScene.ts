import Phaser from "phaser";
import { candleFlicker, ghostBob } from "../effects";
import { titleButtonRects, titleChoiceAt, titleChoiceForKey, type TitleChoice } from "../title";
import { CANVAS, COLORS, TITLE_BUTTONS, FAINT_FOG, FONT, FX_COLORS, POLISH, POLISH_COLORS, SCREEN, TEXT } from "../presentation";
import { createButton, HUD_PALETTE, type ButtonPalette } from "../../ui/button";
import { drawCandle, drawFogBands, drawGhostSilhouette, drawGradient } from "./backdrop";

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
    const B = TITLE_BUTTONS;
    // Paint-only buttons (hover and pressed states). Clicks are still handled by the scene-wide pointerdown below.
    (["play", "demo"] as const).forEach((choice) => {
      const isPlay = choice === "play";
      const palette: ButtonPalette = {
        normal: { fill: isPlay ? B.fillDefault : B.fill, border: isPlay ? B.borderDefault : B.border },
        hover: HUD_PALETTE.hover,
        down: HUD_PALETTE.down,
      };
      createButton(this, rects[choice], isPlay ? B.playLabel : B.demoLabel, { fontPx: B.fontPx, palette, radius: B.radius, highlight: false });
    });
    let started = false;
    const onKey = (e: KeyboardEvent) => {
      const choice = titleChoiceForKey(e.key, e);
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
    drawGhostSilhouette(g, gx, gy, POLISH.titleGhostScale, POLISH.titleGhostAlpha, POLISH_COLORS.titleGlow, POLISH.titleGlowAlpha);
    drawFogBands(g, this.t, FX_COLORS.fog, FAINT_FOG);
    drawCandle(g, POLISH.candleX, POLISH.candleBaseY, candleFlicker(this.t));
  }
}
