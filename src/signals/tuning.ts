/** Every constant that decides how live signals feel. Times are milliseconds unless the name says otherwise. */
export const TUNING = {
  staleMs: 1500,
  cadence: {
    /** Data older than this cannot pass for a mirror of the player, so play pauses with a hint. */
    limitMs: 2_000,
    memoryMs: 4_000,
    maxArrivals: 15,
    /** A longer silence is an interruption, not a slow rhythm. */
    interruptionMs: 6_000,
  },
  breath: {
    /**
     * 1 when a rising chest trace means breathing in. Presage does not document the sign, so this is an assumption
     * until a person checks it on camera. Only level and phase depend on it; breath events do not.
     */
    polarity: 1,
    windowMs: 12_000,
    /** Posture and auto-exposure make the trace slide; the slope over this window is removed first. */
    trendMs: 24_000,
    trendMinMs: 7_000,
    lowPercentile: 0.05,
    highPercentile: 0.95,
    /** The range never shrinks below this share of the usual breath, so a still chest does not amplify noise. */
    minRangeShare: 0.5,
    /** Range must exceed the sample noise by this factor to count as breathing. */
    minSignalToNoise: 5,
    /** A jump this large (share of the range) between neighbouring samples is a tracker reset, not a breath. */
    jumpShare: 0.6,
    jumpNoise: 8,
    minCutoffHz: 0.9,
    beta: 0.25,
    slopeWindowMs: 300,
    /** Level per second. */
    phaseEnter: 0.12,
    phaseExit: 0.05,
    /** Turning points closer than this in level are ignored. */
    turn: 0.15,
    minDepth: 0.3,
    minMs: 1500,
    maxMs: 12_000,
    readyBreaths: 2,
    readyMs: 12_000,
    /** Two breaths inside this time are not enough evidence for a steady range. */
    minReadyMs: 5_000,
    /** Longer gaps start calibration again. */
    recalibrateMs: 10_000,
    resumeMs: 1_000,
  },
  pace: {
    /** Bounds for "the player's own norm", so rushing cannot become normal and slow breathers are not punished. */
    normMinMs: 2_800,
    normMaxMs: 6_000,
    normStartMs: 4_000,
    learnFirst: 4,
    /** The norm follows calmer breathing sooner than faster breathing. */
    learnSlower: 0.1,
    learnFaster: 0.03,
    /** Share of the norm that counts as fully calm, and as fully rushed. */
    calmShare: 0.8,
    rushedShare: 0.5,
    /** The chest counts as still below this share of the usual breath per second. */
    stillShare: 0.12,
    /** Every breath is briefly still where it turns; this gives that time back, but not the time of a held breath. */
    movingScale: 1.2,
  },
  face: {
    attackMs: 120,
    releaseMs: 250,
    /** Expression scores are confidences, 0 to 100. */
    defaultBaseline: 5,
    maxBaseline: 40,
    deadZone: 8,
    fullRange: 50,
    staleMs: 600,
    neutralMinSamples: 8,
    neutralGraceMs: 3_000,
    talkingOnSamples: 3,
    talkingHoldMs: 600,
  },
  eyes: {
    /** Open-eye reference: high percentile over a window much longer than any closed-eyes moment in the game. */
    baselineMs: 40_000,
    baselinePercentile: 0.85,
    baselineMinSamples: 20,
    plausibleOpen: 0.12,
    /** Shares of the open-eye reference. */
    closeBelow: 0.74,
    /** One sample this low is enough; milder drops need two in a row. */
    closeAtOnce: 0.6,
    openAbove: 0.82,
    mergeMs: 250,
    closedMs: 700,
    staleMs: 500,
  },
  pulse: { minBpm: 35, maxBpm: 200, keepMs: 10_000 },
  hint: { appearMs: 700, chestStaleMs: 2_500 },
  /** Face visible this long lets play begin even when no breath has been found. */
  warmupMs: 12_000,
  paw: {
    inhaleMs: 1_900, exhaleMs: 2_100,
    minDepth: 0.35,
  },
} as const;
