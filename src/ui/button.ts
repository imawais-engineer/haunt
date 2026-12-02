import Phaser from "phaser";
import { buttonState, type ButtonState } from "../game/layout";
import { COLORS, FONT, HUD_STYLE } from "../game/presentation";
import type { Rect } from "../game/labels";

export interface ButtonColors {
  readonly fill: number;
  readonly border: number;
}

export interface ButtonPalette {
  readonly normal: ButtonColors;
  readonly hover: ButtonColors;
  readonly down: ButtonColors;
}

/** HUD palette, also used for the pause and end buttons. */
export const HUD_PALETTE: ButtonPalette = {
  normal: { fill: COLORS.button, border: HUD_STYLE.buttonBorder },
  hover: { fill: HUD_STYLE.buttonHover, border: HUD_STYLE.buttonBorderHover },
  down: { fill: HUD_STYLE.buttonDown, border: HUD_STYLE.buttonBorderHover },
};

export interface ButtonOptions {
  readonly fontPx: string;
  readonly palette?: ButtonPalette;
  readonly radius?: number;
  readonly depth?: number;
  readonly highlight?: boolean;
  /** Runs on pointerdown and stops the click reaching the scene. Omit for paint-only buttons. */
  readonly onActivate?: () => void;
}

export interface ButtonHandle {
  readonly text: Phaser.GameObjects.Text;
  /** Shows or hides the button and turns its pointer input on or off. */
  setEnabled(on: boolean): void;
}

/** A rectangle button with distinct normal, hover and pressed paint. Pressed resets on pointerup and pointerout. */
export function createButton(scene: Phaser.Scene, rect: Rect, label: string, o: ButtonOptions): ButtonHandle {
  const palette = o.palette ?? HUD_PALETTE;
  const radius = o.radius ?? 6;
  const depth = o.depth ?? 0;
  const face = scene.add.graphics().setDepth(depth);
  const paint = (state: ButtonState): void => {
    const c = palette[state];
    face.clear();
    face.fillStyle(c.fill).fillRoundedRect(rect.x, rect.y, rect.w, rect.h, radius);
    if (o.highlight !== false) face.fillStyle(HUD_STYLE.highlight, HUD_STYLE.highlightAlpha).fillRoundedRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h / 2 - 2, Math.max(2, radius - 2));
    face.lineStyle(HUD_STYLE.borderWidth, c.border).strokeRoundedRect(rect.x, rect.y, rect.w, rect.h, radius);
  };
  paint("normal");
  const zone = scene.add.zone(rect.x, rect.y, rect.w, rect.h).setOrigin(0).setDepth(depth).setInteractive({ useHandCursor: true });
  const text = scene.add
    .text(rect.x + rect.w / 2, rect.y + rect.h / 2, label, { fontFamily: FONT.family, fontSize: o.fontPx, color: COLORS.buttonText, stroke: HUD_STYLE.strokeText, strokeThickness: 2 })
    .setOrigin(0.5)
    .setDepth(depth);
  let over = false;
  let down = false;
  const sync = (): void => paint(buttonState(over, down));
  zone.on("pointerover", () => {
    over = true;
    sync();
  });
  zone.on("pointerout", () => {
    over = false;
    down = false;
    sync();
  });
  zone.on("pointerup", () => {
    down = false;
    sync();
  });
  zone.on("pointerdown", (_p: unknown, _x: unknown, _y: unknown, event: Phaser.Types.Input.EventData) => {
    over = true;
    down = true;
    sync();
    if (o.onActivate) {
      event.stopPropagation();
      o.onActivate();
    }
  });
  return {
    text,
    setEnabled(on: boolean): void {
      face.setVisible(on);
      text.setVisible(on);
      if (zone.input) zone.input.enabled = on;
      if (!on) {
        over = false;
        down = false;
        sync();
      }
    },
  };
}
