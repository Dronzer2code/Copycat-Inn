import type { NightId, RoomId } from '../shared/contracts.ts';

/** Every gameplay number lives here. Times are seconds, rates are per second, sleepiness is 0..1. */
export const STEP_S = 1 / 30;

export const TUNING = {
  phase: { drowsyAt: 0.6, awakeBelow: 0.45, stirredTo: 0.78 },

  arrivals: {
    firstKnockS: 1.2,
    nextKnockS: 2.2,
    /** The next guest comes anyway after this long, unless two guests are already wide awake. */
    impatientS: 45,
    maxWideAwake: 2,
    knockAgainS: 6,
    walkS: { hearth: 2.4, pantry: 2.8, quilt: 3.4, moon: 3.8, attic: 4.2 } satisfies Record<RoomId, number>,
    /** After the attended guest falls asleep, focus moves to the next restless one. */
    refocusS: 2.4,
    refocusFromNobodyS: 6,
  },

  /** Multiplies breath and blink gains. Night 1 is slower so that each idea has room to land. */
  nightPace: { 1: 0.7, 2: 0.94, 3: 0.97 } satisfies Record<NightId, number>,

  breath: {
    /** Credit is per second of breathing, so fast breathing never pays and very long breaths stop paying. */
    perSecond: 0.023,
    maxCreditS: 8,
    rushedFactor: 0.5,
    share: { pip: 1, bramble: 1, olive: 0.25, tofu: 0.2, mochi: 0.2 },
  },

  pip: {
    minSmile: 0.12,
    fullSmile: 0.45,
    uncurlS: 4,
    uncurledSleepiness: 0.4,
    /** A calm breath warms the ball a little too, so a weak smile signal cannot stall it. */
    uncurlPerBreathS: 0.012,
    neighbourUncurl: 0.12,
  },

  /** One false ending each: Bramble snores himself awake, Olive peeks. Always on Night 1, then by chance. */
  falseEnding: { laterChance: 0.6, bramble: { at: 0.86, to: 0.66 }, olive: { at: 0.95, to: 0.68 } },

  bramble: { smileLoss: 0.03, smileLossMaxS: 6 },

  olive: {
    blinkGain: 0.055,
    minGapS: 0.5,
    lazyGapS: 1.4,
    blinkCap: 0.8,
    closedEarly: 0.05,
    closedLate: 0.1,
    stareAfterS: 6,
    stareLoss: 0.01,
    notch: 0.2,
  },

  tofu: {
    durationS: [4.5, 5.5, 6.5],
    gain: [0.3, 0.32, 0.4],
    pauseMinS: 1.6,
    pauseMaxS: 3.4,
    straightFaceS: 0.4,
    /** Starts anyway if the smile signal never settles. */
    composeMaxS: 5,
    graceS: 0.7,
    smileLimit: 0.35,
    smileHoldS: 0.2,
    talkHoldS: 0.6,
    laughS: 2,
    /** Tofu tires of its own joke: each failure makes the retry gentler, the last one ends the gag. */
    easierLimit: 0.08,
    easierS: 0.6,
    failsUntilTired: 4,
    /** Left alone, Tofu remembers a joke and sets off the rooms next door. */
    rememberMinS: 12,
    rememberMaxS: 18,
  },

  mochi: {
    /** Mochi gets faster as the duel goes on, then slows down for the last, sleepy face. */
    showS: [1.6, 1.4, 1.2, 1, 1.5],
    turnS: { smile: 6, blink: 6, breath: 10, eyesClosed: 7 },
    cheerS: 1.1,
    teaseS: 1.3,
    gain: [0.18, 0.18, 0.18, 0.18, 0.4],
    smileLevel: 0.22,
    smileHoldS: 0.4,
    blinkDelayS: 0.35,
    breathRise: 0.4,
    closedS: 1.2,
    missesUntilSwap: 2,
    missesUntilMercy: 4,
  },

  giggle: {
    broadSmile: 0.6,
    rearmBelow: 0.4,
    spreadAfterS: 1,
    /** A smile held longer than this is old news and stops spreading. */
    spreadUntilS: 5,
    staggerS: 0.45,
    lastsS: 2.6,
    passOnAfterS: 1.1,
    maxDepth: 3,
    immuneS: 8,
    loss: 0.1,
    lossDecay: 0.8,
    /** On top of spreadAfterS: a broad smile of about 2.6 s wakes the room next door. */
    stirExposureS: 1.6,
    exposureDecay: 0.5,
    maxStirs: 2,
    stirGiggleS: 1.4,
    /** A sleeping neighbour chuckles this long before anything worse happens. */
    dreamS: 1.2,
  },

  cosy: {
    /** Per sleeping neighbour (two at most). */
    attended: 0.012,
    unattended: 0.004,
    unattendedCap: 0.58,
    stepGuestCap: 0.94,
    /** Drowsy guests left in peace drift off by themselves. */
    settle: 0.007,
    settleQuietS: 5,
  },

  /** Kindness for signals that never read: after a while the attended guest simply gets tired. */
  patience: { afterS: 45, lullS: 11, rate: 0.01, growth: 0.0006, max: 0.03 },

  /** The attended guest yawns when nothing has happened for a while. */
  yawn: { afterS: 5, lastsS: 1.8 },

  hop: { surprise: 0.6, rearmBelow: 0.3, cooldownS: 8 },

  lightsOut: {
    closedS: 4,
    reopenDecay: 0.5,
    /** With no eye reading, the dark does the work. */
    unreadGraceS: 5,
    readGraceS: 14,
    unaidedS: 6,
    openHoldS: 0.25,
    unreadMorningS: 2.2,
    longestWaitS: 15,
  },

  stars: {
    goodNeighbours: { 1: 2, 2: 2, 3: 3 } satisfies Record<NightId, number>,
    strayGiggles: { 1: 1, 2: 1, 3: 2 } satisfies Record<NightId, number>,
  },

  mirror: { tauS: 0.055, neighbour: 0.35, blinkS: 0.18, waitingBreath: 0.2 },
} as const;
