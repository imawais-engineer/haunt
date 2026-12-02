// Phaser-free night progress helpers: Fled counter, dawn warning, banner queue, end-screen stats.
import { NIGHT, type InvestigatorKind } from "../core/balance";
import { formatClock } from "./dawn";
import { KIND_LABELS, PROGRESS } from "./presentation";

/** 'Fled: X / N'. */
export function fledText(gone: number, total: number): string {
  return `Fled: ${gone} / ${total}`;
}

export function countGone(states: readonly string[]): number {
  return states.filter((s) => s === "gone").length;
}

// --- Dawn warning ------------------------------------------------------------------------------------

export interface DawnWarningState {
  readonly fired: boolean;
}

export const initialDawnWarning: DawnWarningState = { fired: false };

/** True while the clock is at or under the warning time. Drives the clock colour. */
export function inDawnWarning(timeLeft: number, threshold: number = PROGRESS.dawnWarnSeconds): boolean {
  return timeLeft <= threshold;
}

/** Fires exactly once, the first time timeLeft is at or under the threshold. */
export function stepDawnWarning(
  state: DawnWarningState,
  timeLeft: number,
  threshold: number = PROGRESS.dawnWarnSeconds,
): { state: DawnWarningState; fire: boolean } {
  if (state.fired || !inDawnWarning(timeLeft, threshold)) return { state, fire: false };
  return { state: { fired: true }, fire: true };
}

// --- Banner queue ------------------------------------------------------------------------------------

export interface Banner {
  readonly key: string;
  readonly text: string;
  /** Scene time the banner became visible. Undefined while it waits in the queue. */
  readonly start?: number;
}

export type BannerQueue = readonly Banner[];

export const emptyBanners: BannerQueue = [];

/**
 * Adds a banner. A key already queued or showing is ignored. When the queue is full the oldest waiting
 * banner is dropped (the one showing is never dropped); with nothing waiting to drop, the new banner is ignored.
 */
export function enqueueBanner(q: BannerQueue, key: string, text: string, max: number = PROGRESS.bannerMaxQueue): BannerQueue {
  if (q.some((b) => b.key === key)) return q;
  let next = q;
  if (next.length >= max) {
    const waiting = next.findIndex((b) => b.start === undefined);
    if (waiting < 0) return q;
    next = next.filter((_, i) => i !== waiting);
  }
  return [...next, { key, text }];
}

/** Starts the head banner when none is showing and removes it once its time is up. */
export function tickBanners(q: BannerQueue, now: number, seconds: number = PROGRESS.bannerSeconds): BannerQueue {
  let next = q;
  const head = next[0];
  if (head && head.start !== undefined && now - head.start >= seconds) next = next.slice(1);
  const first = next[0];
  if (first && first.start === undefined) next = [{ ...first, start: now }, ...next.slice(1)];
  return next;
}

export function currentBanner(q: BannerQueue): Banner | null {
  const head = q[0];
  return head && head.start !== undefined ? head : null;
}

/** 0..1 opacity: fades in and out over `fade` seconds at both ends of the banner's time. */
export function bannerAlpha(b: Banner, now: number, seconds: number = PROGRESS.bannerSeconds, fade: number = PROGRESS.bannerFadeSeconds): number {
  if (b.start === undefined) return 0;
  const age = now - b.start;
  if (age < 0 || age > seconds) return 0;
  if (fade <= 0) return 1;
  return Math.max(0, Math.min(1, age / fade, (seconds - age) / fade));
}

export function fledBannerText(kind: InvestigatorKind, gone: number, total: number): string {
  return `${KIND_LABELS[kind]} fled! ${gone} of ${total} gone`;
}

export function panicBannerText(kind: InvestigatorKind): string {
  return `${KIND_LABELS[kind]} panicked!`;
}

/** The banner (if any) for an investigator state change. `gone` is the count including this one. */
export function bannerForTransition(
  kind: InvestigatorKind,
  prev: string | undefined,
  next: string,
  gone: number,
  total: number,
): { key: string; text: string } | null {
  if (prev === undefined || prev === next) return null;
  if (next === "gone") return { key: `fled:${kind}`, text: fledBannerText(kind, gone, total) };
  if (next === "panicked") return { key: `panic:${kind}`, text: panicBannerText(kind) };
  return null;
}

// --- End-screen stats --------------------------------------------------------------------------------

export interface EndStats {
  /** Seconds of the night used. */
  readonly secondsUsed: number;
  readonly fled: number;
  readonly total: number;
  readonly scares: number;
}

export function nightSecondsUsed(timeLeft: number): number {
  return Math.min(NIGHT.durationSeconds, Math.max(0, NIGHT.durationSeconds - timeLeft));
}

/** 'Night: 3:12 | Fled: 2 / 3 | Scares: 14'. */
export function statsLine(s: EndStats): string {
  return `Night: ${formatClock(s.secondsUsed)} | ${fledText(s.fled, s.total)} | Scares: ${s.scares}`;
}

/** Scene data is untrusted: returns clean stats or null when missing or malformed. */
export function normalizeStats(raw: unknown): EndStats | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
  if (!ok(r.secondsUsed) || !ok(r.fled) || !ok(r.total) || !ok(r.scares)) return null;
  return { secondsUsed: r.secondsUsed, fled: r.fled, total: r.total, scares: r.scares };
}
