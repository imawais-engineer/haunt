// Presentation constants (Day 2 grey-box). The ONLY place besides balance.ts
// where layout, colour, font and HUD sizes may be written as numbers.
// Gameplay tuning (damage, speed, radii, timers) stays in core/balance.ts.

import { MANSION } from "../core/balance";

export const HUD_HEIGHT = 100;
/** Right-hand control panel: a column beside the mansion (outside the rooms) holding Pause, Take over and End. */
export const SIDE_PANEL = {
  width: 132,
  fill: 0x14111c,
  edge: 0x3a3150,
  pad: 12,
  buttonWidth: 108,
  buttonHeight: 36,
  pauseY: 24,
  takeOverY: 72,
  /** End sits at the bottom of the column (y 584-620), 54 logical px above Release (y 674-706 in the HUD strip), with no confirm step. */
  endY: 584,
  fontPx: "14px",
  pauseLabel: "Pause (P)",
  resumeLabel: "Resume (P)",
  takeOverLabel: "Take over",
  endLabel: "End night",
  endPalette: {
    normal: { fill: 0x4a1f2a, border: 0xd0506a },
    hover: { fill: 0x6b2b3b, border: 0xff8aa0 },
    down: { fill: 0x2e121a, border: 0xff8aa0 },
  },
  takeOverPalette: {
    normal: { fill: 0x5a4a1a, border: 0xffd479 },
    hover: { fill: 0x7a6523, border: 0xffe9a8 },
    down: { fill: 0x3a2f10, border: 0xffe9a8 },
  },
  /** Above the pause dim (40) so Pause/Resume and End stay bright and usable while paused. */
  depth: 42,
} as const;

export const CANVAS = { width: MANSION.width + SIDE_PANEL.width, height: MANSION.height + HUD_HEIGHT } as const;

export const COLORS = {
  background: 0x0b0a12,
  floor: 0x2a2433,
  roomLine: 0x6b5b7b,
  roomLabel: "#9d8fb0",
  object: 0x8a6d3b,
  objectPossessed: 0xc9a227,
  objectGlow: 0xb8f2ff,
  door: 0x5a3a22,
  exit: 0x7be07b,
  ghost: 0xe8f7ff,
  text: "#e8e2f0",
  hudPanel: 0x14111c,
  barBack: 0x2e2a38,
  ectoplasm: 0x5fd3e6,
  skyNight: 0x0d1033,
  skyDawn: 0xf4a259,
  sun: 0xfff1b0,
  button: 0x3a3150,
  buttonText: "#ffffff",
  win: "#7be07b",
  lose: "#e06b6b",
} as const;

/** Tint per investigator state (sanity.ts InvestigatorState). */
export const STATE_COLORS = {
  investigate: 0xdddddd,
  rattled: 0xf2d95c,
  panicked: 0xf29b4b,
  fleeing: 0xe05555,
  gone: 0x000000,
} as const;

export const KIND_LABELS = { skeptic: "Skeptic", medium: "Medium", photographer: "Photographer" } as const;
export const ROOM_LABELS = {
  entrance: "Entrance Hall",
  study: "Study",
  bedroom: "Bedroom",
  dining: "Dining room",
} as const;
export const OBJECT_LABELS = { chandelier: "Chandelier", piano: "Piano", mirror: "Mirror", painting: "Painting" } as const;

export const FONT = { family: "Georgia, serif", small: "12px", medium: "16px", large: "28px", title: "56px" } as const;

export const SIZES = {
  objectRadius: 16,
  objectHitRadius: 32,
  glowRadius: 28,
  ghostRadius: 12,
  ghostWanderAlpha: 0.25,
  ghostAlpha: 0.9,
  actorRadius: 12,
  doorRadius: 14,
  exitRadius: 22,
  roomLineWidth: 2,
  labelOffsetY: 26,
  actorLabelOffsetY: 34,
  /** Extra lift per investigator so labels of a clustered group do not overlap. */
  actorLabelStaggerY: 30,
  maxFrameSeconds: 0.1,
  scareFlashMs: 120,
  fadeMs: 250,
} as const;

export const HUD = {
  pad: 12,
  skyHeight: 18,
  barWidth: 130,
  barHeight: 16,
  barGap: 20,
  sunRadius: 8,
  rowSky: 8,
  rowBars: 38,
  rowLabels: 60,
  buttonWidth: 100,
  buttonHeight: 32,
  buttonGap: 12,
  muteButtonWidth: 90,
  /** Buttons sit above the bars row so the large clock below them cannot overlap. */
  rowButtons: 34,
  rowClock: 68,
  clockFontPx: "22px",
  clockWidth: 130,
  clockHeight: 30,
  fledFontPx: "16px",
  fledWidth: 112,
  fledHeight: 22,
  fledRow: 72,
  fledGap: 16,
  buttonFontPx: "12px",
} as const;

/** Rough text metrics for the pure layout checks (Georgia is wide; stay conservative). */
export const LAYOUT = {
  charWidth: 0.55,
  lineHeight: 1.3,
  labelPad: 6,
} as const;

/** Night progress feel: warning time, banners, clock colours. Seconds unless noted. */
export const PROGRESS = {
  dawnWarnSeconds: 60,
  dawnWarnText: "Dawn in 60s",
  clockWarnColor: "#ffb347",
  clockColor: "#ffffff",
  clockStrokeWidth: 4,
  bannerSeconds: 2.2,
  bannerFadeSeconds: 0.3,
  bannerMaxQueue: 4,
  bannerY: 70,
  bannerFontPx: "22px",
  bannerPadX: 18,
  bannerPadY: 8,
  bannerRadius: 14,
  bannerFill: 0x0b0a12,
  bannerFillAlpha: 0.88,
  bannerBorder: 0xffd479,
  bannerText: "#ffffff",
  bannerDepth: 30,
} as const;

/** Pause overlay. */
export const PAUSE = {
  depth: 40,
  dimAlpha: 0.6,
  dimColor: 0x000000,
  titleFontPx: "48px",
  titleY: 270,
  buttonY: 350,
  buttonWidth: 170,
  buttonHeight: 40,
  hintY: 420,
  hint: "P or Esc to resume",
  title: "PAUSED",
  resumeLabel: "Resume",
} as const;

/** End screen extras: stats line, restart button, prompt pill, motif. */
export const END = {
  statsY: 262,
  statsFontPx: "20px",
  buttonY: 340,
  buttonWidth: 190,
  buttonHeight: 44,
  buttonLabel: "Haunt again",
  buttonFontPx: "20px",
  pillFill: 0x0b0a12,
  pillFillAlpha: 1,
  pillText: "#ffffff",
  pillPadX: 16,
  pillPadY: 8,
  pillRadius: 12,
  pillBorder: 0x8a7aa0,
  motifGhostX: 150,
  motifGhostY: 560,
  motifGhostScale: 4,
  motifGhostAlpha: 0.14,
  motifCandleX: 810,
  motifCandleBaseY: 600,
} as const;

export const SCREEN = {
  titleY: 200,
  subtitleY: 300,
  hintY: 460,
  wrapWidth: 700,
} as const;

export const TEXT = {
  title: "HAUNT",
  instructions:
    "Click an object to possess it. Click again to scare. Drive every investigator out before dawn. WASD or arrows drift. E possesses, Space scares, R releases.",
  startHint: "Click or press Enter to begin",
  restartHint: "Click, Enter, R or Esc to haunt again",
  win: "They fled. The house is yours.",
  lose: "Dawn broke. They stayed.",
  insufficient: "Not enough ectoplasm",
  recharging: "Still recharging",
} as const;

/** Short barks shown above an investigator when their state worsens. */
export const BARKS = {
  skeptic: { rattled: "Probably a draft.", panicked: "This is not possible!", fleeing: "I'm out of here!" },
  medium: { rattled: "Something is here...", panicked: "It is angry!", fleeing: "Leave this place!" },
  photographer: { rattled: "Did you see that?", panicked: "Get the shot! Get out!", fleeing: "No photo is worth this!" },
} as const;

/** Day 6 polish: notices, barks, costume, vignette, title and end screens. Seconds unless noted. */
export const POLISH = {
  noticeSeconds: 1.2,
  noticeLiftPx: 44,
  noticeRisepx: 14,
  ectoFlashSeconds: 0.5,
  buzzFreq: 90,
  buzzGain: 0.14,
  buzzSeconds: 0.18,
  barkSeconds: 1.8,
  barkLiftPx: 30,
  barkFontPx: "11px",
  cameraShakeMs: 160,
  cameraShakeIntensity: 0.004,
  vignetteSteps: 8,
  vignetteBand: 90,
  vignetteAlpha: 0.45,
  ghostBodyWidth: 22,
  ghostBodyHeight: 26,
  ghostBobPx: 3,
  ghostBobHz: 0.6,
  ghostHemWaves: 4,
  ghostEyeRadius: 2.2,
  ghostEyeGap: 5,
  possessGlowRadius: 30,
  possessGlowAlpha: 0.24,
  portraitRadius: 7,
  portraitGap: 5,
  tickWidth: 2,
  gradientBands: 24,
  titleFogBands: 6,
  titleGhostScale: 5,
  titleGhostAlpha: 0.14,
  titleGlowAlpha: 0.12,
  titleGhostX: 150,
  titleGhostY: 440,
  candleGlowAlpha: 0.08,
  candleX: 90,
  candleBaseY: 520,
  candleHeight: 40,
  candleWidth: 12,
  candleFlameRadius: 7,
  candleGlowRadius: 110,
} as const;

export const FAINT_FOG = 0.08;

export const POLISH_COLORS = {
  vignette: 0x000000,
  tick: 0xffffff,
  notice: "#ff9c9c",
  noticeBar: 0xe05555,
  bark: "#ffffff",
  possessGlow: 0xb8f2ff,
  ghostEye: 0x14111c,
  portraitSkin: 0xe8d5c0,
  titleTop: 0x05040a,
  titleBottom: 0x2a1f3d,
  titleGlow: 0xb8f2ff,
  candleBody: 0xe8e2c8,
  endWinTop: 0x2a2f6b,
  endWinBottom: 0xf4a259,
  endLoseTop: 0x030307,
  endLoseBottom: 0x1a1626,
} as const;

/** Day 3 scare animation, atmosphere and investigator drawing. Seconds unless noted. */
export const FX = {
  scareSeconds: 0.9,
  shakeAmplitude: 4,
  shakeHz: 28,
  flareRadius: 70,
  flareAlpha: 0.7,
  chandelierSwingRad: 0.7,
  chandelierSwingHz: 3,
  pianoSlamAt: 0.55,
  mirrorCrackAt: 0.4,
  paintingTiltRad: 0.5,
  paintingDropAt: 0.6,
  paintingDropPx: 26,
  objectIconSize: 12,
  flickerHz: 7,
  flickerDepth: 0.35,
  fogAlpha: 0.22,
  fogBand: 70,
  fogSteps: 5,
  fogDriftHz: 0.15,
  bodyWidth: 18,
  bodyHeight: 26,
  headRadius: 7,
  bobPx: 2,
  bobHzPerSpeed: 0.06,
  leanPx: 4,
  trembleAmplitude: 1.5,
  senseRingRadius: 30,
  senseRingHz: 1.5,
  armLength: 12,
  cameraWidth: 10,
  cameraHeight: 7,
  flashBurstRadius: 44,
  strideLengthPx: 28,
  pathDotGap: 12,
  pathDotRadius: 1.5,
  facingMinDx: 0.05,
  flickerLightAlpha: 0.12,
  flickerLightScale: 1.8,
  flameRadius: 3,
  gutterMin: 0.25,
  pianoLidOpenRad: 0.7,
  flashAlpha: 0.6,
  pathAlpha: 0.5,
  /** Fading footprint trail behind a fleeing investigator. */
  trailSeconds: 1.6,
  trailSpacingPx: 18,
  trailRadius: 3,
  trailAlpha: 0.5,
} as const;

export const ACTOR_LOOK = {
  skeptic: { coat: 0x3d4a5c, accent: 0xb9c4d6 },
  medium: { coat: 0x5b3a78, accent: 0xd7b8f0 },
  photographer: { coat: 0x5a4a32, accent: 0xf0e2b0 },
} as const;

/** Procedural WebAudio settings. Gains 0..1, frequencies Hz, times seconds. */
export const AUDIO = {
  master: 0.5,
  humFreq: 55,
  humGain: 0.07,
  humDetune: 1.5,
  humLfoHz: 0.2,
  humLfoDepth: 0.02,
  footstepGain: 0.12,
  footstepFreq: 140,
  footstepSeconds: 0.07,
  screamGain: 0.18,
  screamFrom: 700,
  screamTo: 1500,
  screamSeconds: 0.7,
  stingGain: 0.25,
  winNotes: [392, 523.25, 659.25],
  loseNotes: [196, 174.6, 146.8],
  stingNoteSeconds: 0.35,
  stingerGain: 0.3,
  stingerSeconds: 0.9,
  chandelierFreq: 300,
  pianoNotes: [233.1, 246.9, 349.2, 370],
  pianoNoteSeconds: 0.12,
  mirrorFreq: 2400,
  paintingFreq: 90,
  noiseSeconds: 0.5,
} as const;

export const FX_COLORS = {
  candle: 0xffb347,
  flare: 0xbff3ff,
  fog: 0x9a8fb5,
  pendulum: 0xc9a227,
  piano: 0x1c1822,
  pianoLid: 0xe8e2f0,
  mirror: 0x8fb8c9,
  crack: 0xffffff,
  frame: 0x8a5a2b,
  flash: 0xffffff,
  path: 0xf2d95c,
  sense: 0xd7b8f0,
  trail: 0xe05555,
} as const;

/** Label pills above investigators. */
export const LABEL_STYLE = {
  fontPx: "11px",
  padX: 6,
  padY: 2,
  radius: 7,
  /** Gap from the head top to the pill bottom. Bark sits higher (see POLISH.barkLiftPx). */
  liftPx: 24,
  gap: 2,
  fill: 0x120f1a,
  fillAlpha: 0.82,
  border: 0x6b5b7b,
  objectOffsetY: 38,
} as const;

/** Ghost glow (always visible) and its fading trail. */
export const GHOST_GLOW = {
  /** Stacked translucent circles: radius multiplier and alpha, outermost first. */
  layers: [
    { r: 2.6, a: 0.05 },
    { r: 2.0, a: 0.08 },
    { r: 1.5, a: 0.12 },
    { r: 1.1, a: 0.18 },
  ],
  baseRadius: 26,
  wanderScale: 0.85,
  revealedScale: 1.15,
  possessScale: 1.5,
  color: 0xb8f2ff,
  wanderColor: 0x9fb8ff,
} as const;

export const GHOST_TRAIL = {
  seconds: 0.7,
  spacingPx: 9,
  radius: 7,
  alpha: 0.28,
  color: 0xb8f2ff,
} as const;

/** HUD styling. */
export const HUD_STYLE = {
  border: 0x8a7aa0,
  borderWidth: 2,
  highlight: 0xffffff,
  highlightAlpha: 0.18,
  lowPulseHz: 1.6,
  lowColor: 0xff5a3c,
  lowColorAlt: 0xffa040,
  lowText: "#ff8a66",
  strokeText: "#000000",
  strokeWidth: 3,
  buttonHover: 0x5a4c80,
  buttonDown: 0x2a2240,
  buttonBorder: 0x8a7aa0,
  buttonBorderHover: 0xe0d0ff,
  tickCaption: "possess",
  numberPill: { w: 66, h: 14, fill: 0x0b0a12, alpha: 0.82, radius: 7, border: 0x8a7aa0 },
} as const;

/** Static room dressing sizes (Day 8 FEAT-003). */
export const DRESSING = {
  plankHeight: 14,
  plankWidth: 90,
  trimHeight: 10,
  wallBandHeight: 14,
  rugInset: 8,
  rugFringe: 5,
  fringeGap: 6,
  glowTexture: 128,
  glowKey: "glow-pool",
  roomGlowScale: 4.2,
  roomGlowAlpha: 0.27,
  objectGlowScale: 2.4,
  objectGlowAlpha: 0.32,
  /** Warm bright core baked into the glow texture (fraction of radius, alpha). */
  glowCoreRadius: 0.2,
  glowCoreAlpha: 0.9,
  /** Per-light flicker speed range so lights do not pulse together. */
  glowRateMin: 0.8,
  glowRateMax: 1.3,
  /** Darkness baked over the static floors so the glow pools read. */
  ambientAlpha: 0.2,
  /** Soft layered shadows under furniture and scare objects (drawn once). */
  shadowLayers: 3,
  shadowAlpha: 0.14,
  shadowObjectWidth: 46,
  shadowObjectHeight: 14,
  shadowObjectDrop: 16,
  possessHaloRadius: 40,
  possessHaloAlpha: 0.35,
  crystalCount: 7,
  doorWidth: 30,
  doorHeight: 44,
} as const;

/** Ectoplasm wisps on scares. Pool is fixed; budget halves it when frames run slow. Seconds and px/s. */
export const WISPS = {
  pool: 24,
  burst: 12,
  life: 1.1,
  spread: 16,
  riseSpeed: 42,
  driftSpeed: 18,
  curlHz: 1.4,
  curlSpeed: 22,
  radius: 3.6,
  alpha: 0.6,
  color: 0xbff7e6,
  coreColor: 0xffffff,
  /** Average frame time (ms) above which the pool limit halves. */
  budgetMs: 40,
  budgetSmoothing: 0.05,
} as const;

/** Slow dust motes catching the light. Drawn in the same Graphics pass as the actors. */
export const MOTES = {
  count: 30,
  speed: 5,
  radius: 1.3,
  alpha: 0.2,
  color: 0xf2e2b8,
  twinkleHz: 0.25,
} as const;

export const DRESS_COLORS = {
  outside: 0x15121d,
  plankA: 0x3b2c26,
  plankB: 0x33261f,
  plankSeam: 0x1f1612,
  plankDining: 0x2f2530,
  plankDiningB: 0x372b38,
  wallBand: 0x1b1623,
  trim: 0x5a4636,
  trimLight: 0x7b6149,
  rugBase: 0x5a1f2b,
  rugBorder: 0xb08a3e,
  rugInner: 0x3d1520,
  rugDiamond: 0x8c3a47,
  rugFringe: 0xd8c79a,
  bedWood: 0x4a3222,
  bedBlanket: 0x3c4a78,
  bedBlanketDark: 0x2c3659,
  pillow: 0xe8e2f0,
  deskWood: 0x56392a,
  deskTop: 0x6b4733,
  chair: 0x40291f,
  shelfWood: 0x3b2619,
  shelfBack: 0x1d130d,
  books: [0x8c2f39, 0x2f6b8c, 0xc9a227, 0x4f7a3c, 0x7a4f9c, 0xb8602c] as readonly number[],
  tableWood: 0x5b3b2a,
  tableCloth: 0xd8d0c0,
  plate: 0xf2efe6,
  nightstand: 0x4a3222,
  sideboard: 0x4a3222,
  candleGlow: 0xffb347,
  doorFrame: 0x6b4a2e,
  doorFill: 0x3a2414,
  doorKnob: 0xc9a227,
  gold: 0xc9a227,
  goldDark: 0x8a6d3b,
  crystal: 0xcfeeff,
  mirrorGlass: 0xa7d0e0,
  mirrorHighlight: 0xffffff,
  pianoBody: 0x15121b,
  pianoSheen: 0x3a3447,
  keyWhite: 0xf2efe6,
  keyBlack: 0x0e0c12,
  paintingSky: 0x27345e,
  paintingMoon: 0xf2e6b0,
  paintingHill: 0x1c2c27,
  paintingHouse: 0x0e0d12,
  paintingWindow: 0xffc65c,
} as const;

/** Plain-language pill words (Day 8 fixes). Investigating actions use one word per investigator kind. */
export const PILL_WORDS = {
  investigating: { skeptic: "searching", medium: "sensing", photographer: "watching" },
  freeze: "frozen",
  "back-away": "retreating",
  "run-to-door": "fleeing",
  gone: "fled",
} as const;

/** Layout of the doorways, the front-door porch and the void wallpaper. */
export const DOORWAY = {
  /** Gap width along the shared wall. */
  width: 48,
  /** Clearance depth kept free of furniture on each side of the wall. */
  clearDepth: 22,
  /** Candidate search step along the shared wall. */
  step: 4,
  /** Keep the gap this far from the ends of the shared wall. */
  inset: 8,
  /** Patrol waypoints and objects are kept this far from the gap zone. */
  pointMargin: 12,
  jamb: 6,
  porchWidth: 36,
  /** The porch runs this many px past the door point. */
  porchOverrun: 20,
  doorLeafHeight: 12,
  doorLeafWidth: 30,
} as const;

export const DOORWAY_COLORS = {
  floor: 0x2b2018,
  threshold: 0x8a6d3b,
  jamb: 0x6b4a2e,
  jambLight: 0x8b6a47,
  porchFloor: 0x2a2019,
  porchPlank: 0x1f1612,
} as const;

export const WALLPAPER = {
  stripe: 22,
  stripeA: 0x2a1230,
  stripeB: 0x231029,
  dotColor: 0xc9a227,
  dotAlpha: 0.14,
  dotRadius: 3,
  cellW: 44,
  cellH: 64,
  /** Black overlay so the mansion sits in darkness. */
  shadeAlpha: 0.45,
} as const;

/** Investigator figure details (Day 8 fixes). */
export const FIGURE = {
  outline: 0x0b0a12,
  skin: 0xe8c9a0,
  shadowAlpha: 0.35,
  headRingWidth: 2,
  notebook: { w: 8, h: 11, paper: 0xf2efe6, ruling: 0x6b6b7a, pencil: 0xc9a227 },
  shawl: { drop: 12, fringe: 0xd7b8f0, base: 0x7a4f9c },
  camera: { w: 14, h: 10, body: 0x1c1a22, lens: 0x9ad0e8, strap: 0xf0e2b0 },
} as const;

/** Day 8 Computer Mode: title buttons and the on-screen badge. Pixels in canvas space unless noted. */
export const COMPUTER = {
  badgeText: "COMPUTER PLAYING",
  badgeSubtext: "Press any key or click to take over",
  badgeX: MANSION.width / 2,
  badgeY: 10,
  badgeFontPx: "18px",
  badgeSubFontPx: "12px",
  badgeColor: "#ffd479",
  badgeSubColor: "#e8e2f0",
  badgeFill: 0x14111c,
  badgeFillAlpha: 0.82,
  badgeBorder: 0xffd479,
  badgePadX: 14,
  badgePadY: 6,
  badgeDepth: 20,
  badgeSubGap: 2,
  badgeRadius: 8,
  badgeLineWidth: 2,
  badgeLineAlpha: 0.9,
} as const;

/** Title screen buttons. Hit rectangles are shared by drawing and click handling. */
export const TITLE_BUTTONS = {
  y: 392,
  width: 150,
  height: 34,
  gap: 20,
  playLabel: "Play",
  demoLabel: "Computer Demo",
  fill: 0x3a3150,
  fillDefault: 0x4b3f6b,
  border: 0x9d8fb0,
  borderDefault: 0xb8f2ff,
  fontPx: "16px",
  radius: 7,
  hint: "Enter to play. C for a computer demo.",
} as const;
