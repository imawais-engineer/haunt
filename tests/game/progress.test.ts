import { describe, expect, it } from "vitest";
import { NIGHT } from "../../src/core/balance";
import {
  bannerAlpha,
  bannerForTransition,
  countGone,
  currentBanner,
  emptyBanners,
  enqueueBanner,
  fledText,
  initialDawnWarning,
  inDawnWarning,
  normalizeStats,
  statsLine,
  stepDawnWarning,
  tickBanners,
} from "../../src/game/progress";
import { PROGRESS } from "../../src/game/presentation";

describe("Fled counter", () => {
  it("formats and counts gone investigators", () => {
    expect(fledText(0, 3)).toBe("Fled: 0 / 3");
    expect(fledText(2, 3)).toBe("Fled: 2 / 3");
    expect(countGone(["gone", "fleeing", "gone", "investigate"])).toBe(2);
  });
});

describe("dawn warning", () => {
  it("fires once when time first reaches 60 s and never again", () => {
    let st = initialDawnWarning;
    let fires = 0;
    for (const t of [300, 120, 61, 60, 59, 30, 0]) {
      const r = stepDawnWarning(st, t);
      st = r.state;
      if (r.fire) fires++;
    }
    expect(fires).toBe(1);
  });
  it("does not fire above the threshold and does not re-fire after climbing back", () => {
    const a = stepDawnWarning(initialDawnWarning, 61);
    expect(a.fire).toBe(false);
    const b = stepDawnWarning(a.state, 59.9);
    expect(b.fire).toBe(true);
    expect(stepDawnWarning(b.state, 100).fire).toBe(false);
    expect(stepDawnWarning(b.state, 40).fire).toBe(false);
  });
  it("uses the presentation constant, and the clock warns at and below it", () => {
    expect(PROGRESS.dawnWarnSeconds).toBe(60);
    expect(inDawnWarning(60)).toBe(true);
    expect(inDawnWarning(60.1)).toBe(false);
  });
});

describe("banner queue", () => {
  it("shows the first banner, then the next, each for its duration", () => {
    let q = enqueueBanner(emptyBanners, "a", "A");
    q = enqueueBanner(q, "b", "B");
    q = tickBanners(q, 10);
    expect(currentBanner(q)?.text).toBe("A");
    q = tickBanners(q, 10 + PROGRESS.bannerSeconds - 0.1);
    expect(currentBanner(q)?.text).toBe("A");
    q = tickBanners(q, 10 + PROGRESS.bannerSeconds + 0.01);
    expect(currentBanner(q)?.text).toBe("B");
    q = tickBanners(q, 10 + PROGRESS.bannerSeconds * 2 + 0.02);
    expect(currentBanner(q)).toBeNull();
    expect(q).toHaveLength(0);
  });
  it("ignores a key that is already queued or showing", () => {
    let q = enqueueBanner(emptyBanners, "a", "A");
    q = tickBanners(q, 0);
    expect(enqueueBanner(q, "a", "A again")).toBe(q);
    q = enqueueBanner(q, "b", "B");
    expect(enqueueBanner(q, "b", "B2")).toBe(q);
  });
  it("caps the queue, dropping the oldest waiting banner but never the one showing", () => {
    let q = emptyBanners;
    for (const k of ["a", "b", "c", "d", "e"]) q = enqueueBanner(q, k, k, 3);
    expect(q.map((b) => b.key)).toEqual(["c", "d", "e"]);
    q = tickBanners(q, 0);
    q = enqueueBanner(q, "f", "f", 3);
    expect(q.map((b) => b.key)).toEqual(["c", "e", "f"]);
    expect(currentBanner(q)?.key).toBe("c");
  });
  it("ignores new banners when the only entry is the one showing and the cap is 1", () => {
    let q = tickBanners(enqueueBanner(emptyBanners, "a", "A", 1), 0);
    q = enqueueBanner(q, "b", "B", 1);
    expect(q.map((b) => b.key)).toEqual(["a"]);
  });
  it("fades in and out", () => {
    const b = { key: "a", text: "A", start: 5 };
    const s = PROGRESS.bannerSeconds;
    expect(bannerAlpha(b, 5)).toBe(0);
    expect(bannerAlpha(b, 5 + PROGRESS.bannerFadeSeconds / 2)).toBeCloseTo(0.5);
    expect(bannerAlpha(b, 5 + s / 2)).toBe(1);
    expect(bannerAlpha(b, 5 + s - PROGRESS.bannerFadeSeconds / 2)).toBeCloseTo(0.5);
    expect(bannerAlpha(b, 5 + s + 1)).toBe(0);
    expect(bannerAlpha({ key: "a", text: "A" }, 5)).toBe(0);
  });
});

describe("banner messages", () => {
  it("flee banner names the kind and the count", () => {
    expect(bannerForTransition("skeptic", "fleeing", "gone", 2, 3)).toEqual({ key: "fled:skeptic", text: "Skeptic fled! 2 of 3 gone" });
  });
  it("panic banner", () => {
    expect(bannerForTransition("medium", "rattled", "panicked", 0, 3)).toEqual({ key: "panic:medium", text: "Medium panicked!" });
  });
  it("no banner for other changes, first sight or no change", () => {
    expect(bannerForTransition("medium", "investigate", "rattled", 0, 3)).toBeNull();
    expect(bannerForTransition("medium", "panicked", "fleeing", 0, 3)).toBeNull();
    expect(bannerForTransition("medium", undefined, "panicked", 0, 3)).toBeNull();
    expect(bannerForTransition("medium", "panicked", "panicked", 0, 3)).toBeNull();
  });
});

describe("end stats", () => {
  it("formats the stats line", () => {
    expect(statsLine({ secondsUsed: 192, fled: 2, total: 3, scares: 14 })).toBe("Night: 3:12 | Fled: 2 / 3 | Scares: 14");
    expect(statsLine({ secondsUsed: NIGHT.durationSeconds, fled: 0, total: 3, scares: 0 })).toBe("Night: 5:00 | Fled: 0 / 3 | Scares: 0");
  });
  it("normalizes missing or malformed scene data to null", () => {
    expect(normalizeStats(undefined)).toBeNull();
    expect(normalizeStats({})).toBeNull();
    expect(normalizeStats({ secondsUsed: "x", fled: 1, total: 3, scares: 2 })).toBeNull();
    expect(normalizeStats({ secondsUsed: -1, fled: 1, total: 3, scares: 2 })).toBeNull();
    expect(normalizeStats({ secondsUsed: 10, fled: 1, total: 3, scares: 2 })).toEqual({ secondsUsed: 10, fled: 1, total: 3, scares: 2 });
  });
});
