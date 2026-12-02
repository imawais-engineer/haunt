// Phaser-free input wiring for the scenes, so listener cleanup and the restart guard are testable with fakes.

type Listener = (e?: { repeat?: boolean }) => void;

interface Emitter {
  on(event: string, fn: Listener): unknown;
  once(event: string, fn: Listener): unknown;
  off(event: string, fn: Listener): unknown;
}

export interface KeyboardLike extends Emitter {
  addKeys(keys: Record<string, number>): object;
  removeKey(code: number): unknown;
}

export interface InputLike extends Emitter {
  keyboard: Emitter | null;
}

const MOVE_KEYS = ["LEFT", "RIGHT", "UP", "DOWN", "A", "D", "W", "S"] as const;

export interface KeyHandlers {
  onScare(): void;
  onPossess(): void;
  onRelease(): void;
  onMute(): void;
  onPause(): void;
}

/** Binds the Mansion keyboard shortcuts and movement keys. `dispose` removes exactly what was added. */
export function bindKeys(kb: KeyboardLike | null | undefined, codes: Record<string, number>, h: KeyHandlers) {
  // Held keys auto-repeat keydown events; a pause toggle must fire once per press.
  const onPause: Listener = (e) => {
    if (!e?.repeat) h.onPause();
  };
  const bindings: [string, Listener][] = [
    ["keydown-SPACE", h.onScare],
    ["keydown-E", h.onPossess],
    ["keydown-R", h.onRelease],
    ["keydown-M", h.onMute],
    ["keydown-P", onPause],
    ["keydown-ESC", onPause],
  ];
  for (const [ev, fn] of bindings) kb?.on(ev, fn);
  const keys = kb ? kb.addKeys(Object.fromEntries(MOVE_KEYS.map((k) => [k.toLowerCase(), codes[k]!]))) : null;
  return {
    keys,
    dispose() {
      for (const [ev, fn] of bindings) kb?.off(ev, fn);
      for (const k of MOVE_KEYS) kb?.removeKey(codes[k]!);
    },
  };
}

/** Runs `start` at most once for click, Enter, R or Esc, and removes the remaining listeners when it does. */
export function bindRestart(input: InputLike, start: () => void): () => void {
  let started = false;
  const keyEvents = ["ENTER", "R", "ESC"].map((k) => `keydown-${k}`);
  const restart = () => {
    if (started) return;
    started = true;
    input.off("pointerdown", restart);
    for (const ev of keyEvents) input.keyboard?.off(ev, restart);
    start();
  };
  input.once("pointerdown", restart);
  for (const ev of keyEvents) input.keyboard?.once(ev, restart);
  return restart;
}

interface PointerTarget {
  addEventListener(type: "pointerdown", fn: (e: { timeStamp: number }) => void, options: { capture: boolean }): void;
  removeEventListener(type: "pointerdown", fn: (e: { timeStamp: number }) => void, options: { capture: boolean }): void;
}

/**
 * Listens for raw presses on the game canvas in the capture phase. HUD buttons stop propagation of
 * Phaser's own pointerdown, so a scene-level listener never sees clicks on them. Returns a remover.
 */
export function onCanvasPress(target: PointerTarget, press: (timeStamp: number) => void): () => void {
  const fn = (e: { timeStamp: number }) => press(e.timeStamp);
  target.addEventListener("pointerdown", fn, { capture: true });
  return () => target.removeEventListener("pointerdown", fn, { capture: true });
}
