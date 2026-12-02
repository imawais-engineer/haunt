// WCAG contrast ratio for 0xRRGGBB colours, used to check text legibility.

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function luminance(rgb: number): number {
  const r = (rgb >> 16) & 255;
  const g = (rgb >> 8) & 255;
  const b = rgb & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: number, b: number): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Colour seen when `fill` at `alpha` is drawn over `behind`. */
export function blend(fill: number, alpha: number, behind: number): number {
  const mix = (shift: number) => Math.round(((fill >> shift) & 255) * alpha + ((behind >> shift) & 255) * (1 - alpha));
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}

/** Parses '#rrggbb'. */
export function parseHex(css: string): number {
  return parseInt(css.replace("#", ""), 16);
}
