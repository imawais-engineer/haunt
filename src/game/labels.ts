// Pure, Phaser-free label layout: pill rectangles, overlap tests and collision resolution.

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** True when the rectangles overlap by more than `gap` px on both axes (touching edges do not overlap). */
export function rectsOverlap(a: Rect, b: Rect, gap = 0): boolean {
  return a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
}

/** Pill rectangle for a text of the given size, centred on `cx` with its bottom edge at `bottom`. */
export function pillRect(cx: number, bottom: number, textW: number, textH: number, padX: number, padY: number): Rect {
  const w = textW + padX * 2;
  const h = textH + padY * 2;
  return { x: cx - w / 2, y: bottom - h, w, h };
}

/** Moves a rect so it lies inside `bounds` (rects larger than bounds are pinned to the top-left). */
export function clampRect(r: Rect, bounds: Rect): Rect {
  const x = Math.max(bounds.x, Math.min(bounds.x + bounds.w - r.w, r.x));
  const y = Math.max(bounds.y, Math.min(bounds.y + bounds.h - r.h, r.y));
  return { ...r, x, y };
}

export interface LabelLayout {
  /** Investigator pills in input order, inside bounds, pairwise non-overlapping when space allows. */
  readonly investigators: Rect[];
  /** One flag per object label: true when it must be hidden. */
  readonly hiddenObjects: boolean[];
}

/**
 * Places investigator pills in order. A pill that would overlap an earlier one jumps to the
 * nearest free spot directly above or below it. Object labels are hidden when they collide with
 * any investigator pill or body, or when their object is possessed.
 */
export function resolveLabels(
  investigators: readonly Rect[],
  objects: readonly Rect[],
  bodies: readonly Rect[],
  possessed: readonly boolean[],
  bounds: Rect,
  gap = 2,
): LabelLayout {
  const placed: Rect[] = [];
  for (const raw of investigators) {
    const start = clampRect(raw, bounds);
    const free = (r: Rect): boolean => placed.every((p) => !rectsOverlap(r, p, gap));
    let best = start;
    if (!free(start)) {
      const candidates: Rect[] = [];
      for (const p of placed) {
        candidates.push(clampRect({ ...start, y: p.y - start.h - gap }, bounds), clampRect({ ...start, y: p.y + p.h + gap }, bounds));
      }
      candidates.sort((a, b) => Math.abs(a.y - start.y) - Math.abs(b.y - start.y));
      best = candidates.find(free) ?? start;
    }
    placed.push(best);
  }
  const hiddenObjects = objects.map((o, i) => possessed[i] === true || placed.some((p) => rectsOverlap(o, p, gap)) || bodies.some((b) => rectsOverlap(o, b, gap)));
  return { investigators: placed, hiddenObjects };
}
