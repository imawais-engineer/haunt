// Computer Mode bot timing. Reaction cadence only; gameplay numbers stay in src/core/balance.ts.

export const BOT = {
  /**
   * Seconds between decisions: a deliberate player's reaction time. 0.8 s wins every seeded headless run
   * (npm run simulate:computer) with about 65 s left; cadences from 0.1 s to 1.0 s all win, with 25 to 122 s left.
   */
  decisionSeconds: 0.8,
  /** Key auto-repeats never count as a hand-over. */
  ignoreKeyRepeat: true,
} as const;
