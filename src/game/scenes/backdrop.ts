import Phaser from "phaser";
import { CANVAS, COLORS, FX_COLORS, POLISH, POLISH_COLORS } from "../presentation";

/** Vertical gradient from `top` to `bottom` drawn as bands. */
export function drawGradient(g: Phaser.GameObjects.Graphics, top: number, bottom: number): void {
  const n = POLISH.gradientBands;
  const a = Phaser.Display.Color.ValueToColor(top);
  const b = Phaser.Display.Color.ValueToColor(bottom);
  for (let i = 0; i < n; i++) {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, n - 1, i);
    g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b)).fillRect(0, (CANVAS.height * i) / n, CANVAS.width, CANVAS.height / n + 1);
  }
}

/** Horizontal fog bands near the bottom, drifting with time t. */
export function drawFogBands(g: Phaser.GameObjects.Graphics, t: number, color: number, alpha: number): void {
  for (let i = 0; i < POLISH.titleFogBands; i++) {
    const y = CANVAS.height - 20 - i * 34;
    const dx = Math.sin(t * 0.3 + i) * 40;
    g.fillStyle(color, alpha * (1 - i / POLISH.titleFogBands)).fillEllipse(CANVAS.width / 2 + dx, y, CANVAS.width * 1.1, 46);
  }
}

/** Translucent ghost silhouette, drawn procedurally. (x, y) is the body centre, k the scale. */
export function drawGhostSilhouette(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number, alpha: number, glow: number, glowAlpha: number): void {
  g.fillStyle(glow, glowAlpha).fillCircle(x, y, 14 * k);
  g.fillStyle(COLORS.ghost, alpha).fillCircle(x, y - 6 * k, 9 * k).fillRect(x - 9 * k, y - 6 * k, 18 * k, 14 * k);
  for (let i = 0; i < POLISH.ghostHemWaves; i++) g.fillCircle(x - 9 * k + 2.25 * k + i * 4.5 * k, y + 8 * k, 2.25 * k);
}

/** Candle with a flickering flame and warm glow. `f` is candleFlicker(t). */
export function drawCandle(g: Phaser.GameObjects.Graphics, x: number, baseY: number, f: number): void {
  g.fillStyle(FX_COLORS.candle, POLISH.candleGlowAlpha * f).fillCircle(x, baseY - POLISH.candleHeight, POLISH.candleGlowRadius);
  g.fillStyle(POLISH_COLORS.candleBody).fillRect(x - POLISH.candleWidth / 2, baseY - POLISH.candleHeight, POLISH.candleWidth, POLISH.candleHeight);
  g.fillStyle(FX_COLORS.candle).fillCircle(x, baseY - POLISH.candleHeight - POLISH.candleFlameRadius, POLISH.candleFlameRadius * f);
}
