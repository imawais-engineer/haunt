import Phaser from "phaser";
import type { NightOutcome } from "../../core/night";
import { bindRestart } from "../input";
import { drawFogBands, drawGradient } from "./backdrop";
import { CANVAS, COLORS, FAINT_FOG, FONT, FX_COLORS, POLISH_COLORS, SCREEN, TEXT } from "../presentation";

export class EndScene extends Phaser.Scene {
  private outcome: NightOutcome = "lose";

  constructor() {
    super("End");
  }

  init(data: { outcome?: NightOutcome }): void {
    this.outcome = data.outcome ?? "lose";
  }

  create(): void {
    const won = this.outcome === "win";
    const cx = CANVAS.width / 2;
    const bg = this.add.graphics();
    if (won) drawGradient(bg, POLISH_COLORS.endWinTop, POLISH_COLORS.endWinBottom);
    else {
      drawGradient(bg, POLISH_COLORS.endLoseTop, POLISH_COLORS.endLoseBottom);
      drawFogBands(bg, 0, FX_COLORS.fog, FAINT_FOG * 2);
    }
    this.add
      .text(cx, SCREEN.titleY, won ? TEXT.win : TEXT.lose, {
        fontFamily: FONT.family,
        fontSize: FONT.large,
        color: won ? COLORS.win : COLORS.lose,
      })
      .setOrigin(0.5);
    this.add.text(cx, SCREEN.hintY, TEXT.restartHint, { fontFamily: FONT.family, fontSize: FONT.medium, color: COLORS.roomLabel }).setOrigin(0.5);
    bindRestart(this.input, () => this.scene.start("Mansion", { computer: false }));
  }
}
