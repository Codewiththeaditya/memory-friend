// ---------------------------------------------------------------------------
// Adaptive engine — the ML story of this project.
// ---------------------------------------------------------------------------
// This is an Elo / IRT-style latent-skill estimator, NOT a threshold rule
// such as "score > 80% -> level up". Each cognitive domain (memory,
// attention, routine, pattern) has its own skill estimate, theta.
//
// Model
// -----
// 1. Every session is played at a difficulty rating D (800..1200, set by
//    the current level). The model predicts the player's expected
//    performance from the gap between skill and difficulty, using the
//    logistic (Rasch / Elo) curve:
//
//        expected = 1 / (1 + 10 ^ (-(theta - D) / 400))
//
//    So a player whose theta equals the difficulty is expected to score
//    ~0.50; a player 200 points above it is expected to score ~0.76.
//
// 2. The session's observed performance p (0..1) combines three signals,
//    so a lucky fast guess cannot inflate skill and a slow careful
//    success is still rewarded:
//
//        p = 0.60 * accuracy            (correct / total)
//          + 0.25 * efficiency          (correct / attempts, capped at 1)
//          + 0.15 * speedScore          (1 when mean response <= 4s,
//                                         0 when >= 16s, linear between)
//
//    Accuracy is the strongest signal; attempts punish guessing;
//    speed is deliberately the weakest signal so slow players are
//    never punished for being careful.
//
// 3. Update (one step of stochastic gradient ascent on the logistic
//    loss, i.e. the Elo update):
//
//        theta_new = theta + K * (p - expected),   K = 40
//        theta clamped to [600, 1600]
//
//    Because the update is proportional to the *surprise* (p - expected),
//    a good session at a hard difficulty moves theta a lot, a good
//    session at an easy difficulty moves it a little, and a poor session
//    moves it down. Difficulty therefore moves from the accumulated
//    skill estimate, never from a single round.
//
// 4. Level (1..5) is a band of theta, shown to the player in plain
//    words, never as a number or a clinical score:
//        < 900   Level 1 "Getting easier"
//        900-999 Level 2
//        1000-1099 Level 3 "Just right"
//        1100-1199 Level 4
//        >= 1200 Level 5 "More challenging"
//
// 5. Trend / decline flag (for the caregiver dashboard, Phase 2):
//    baseline = mean theta of the last 5 sessions before the latest 3.
//    If the latest 3 thetas are ALL more than 50 points below the
//    baseline, the domain is flagged "watch" — a sustained fall, not
//    one bad day. This is an engagement flag, never a diagnosis.
// ---------------------------------------------------------------------------

import type { Domain, DomainSkill } from './types';

export const K_FACTOR = 40;
export const THETA_MIN = 600;
export const THETA_MAX = 1600;
export const INITIAL_THETA = 1000;
export const DECLINE_GAP = 50;
export const DECLINE_RUN = 3;

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Difficulty rating for a level (1..5). Level 3 is centred on theta 1000,
 *  so a player at theta 1000 playing at level 3 has expected performance 0.50. */
export function difficultyForLevel(level: number): number {
  return 800 + (clamp(Math.round(level), 1, 5) - 1) * 100;
}

/** Level (1..5) implied by a theta value. */
export function levelForTheta(theta: number): number {
  if (theta < 900) return 1;
  if (theta < 1000) return 2;
  if (theta < 1100) return 3;
  if (theta < 1200) return 4;
  return 5;
}

/** Logistic expected performance, Elo/Rasch curve. */
export function expectedPerformance(theta: number, difficulty: number): number {
  return 1 / (1 + Math.pow(10, -(theta - difficulty) / 400));
}

/** Speed score: 1 at <=4s mean response, 0 at >=16s, linear between. */
export function speedScore(meanResponseMs: number): number {
  const seconds = meanResponseMs / 1000;
  return clamp((16 - seconds) / 12, 0, 1);
}

/** Observed performance p from a session's raw signals. */
export function observedPerformance(input: {
  accuracy: number;
  attempts: number;
  correct: number;
  meanResponseMs: number;
}): number {
  const accuracy = clamp(input.accuracy, 0, 1);
  const efficiency =
    input.attempts > 0 ? clamp(input.correct / input.attempts, 0, 1) : 0;
  return clamp(
    0.6 * accuracy + 0.25 * efficiency + 0.15 * speedScore(input.meanResponseMs),
    0,
    1,
  );
}

/**
 * One adaptive update. Returns the new theta, the new level, and the
 * intermediate values so the UI and tests can show / check the working.
 */
export function updateSkill(
  skill: DomainSkill,
  input: {
    accuracy: number;
    attempts: number;
    correct: number;
    meanResponseMs: number;
    difficulty: number;
  },
): { theta: number; level: number; expected: number; observed: number } {
  const expected = expectedPerformance(skill.theta, input.difficulty);
  const observed = observedPerformance(input);
  const theta = clamp(
    skill.theta + K_FACTOR * (observed - expected),
    THETA_MIN,
    THETA_MAX,
  );
  return { theta, level: levelForTheta(theta), expected, observed };
}

/** Plain-words label for a level — what the player actually sees. */
export function levelLabel(level: number, lang: 'en' | 'hi' | 'as'): string {
  const labels: Record<string, string[]> = {
    en: [
      'Getting easier',
      'Gentle practice',
      'Just right',
      'A good challenge',
      'More challenging',
    ],
    hi: [
      'आसान हो रहा है',
      'हल्का अभ्यास',
      'बिल्कुल सही',
      'अच्छी चुनौती',
      'और चुनौतीपूर्ण',
    ],
    as: [
      'সহজ হৈ আহিছে',
      'লাহে লাহে অভ্যাস',
      'ঠিকেই আছে',
      'ভাল প্ৰত্যাহ্বান',
      'আৰু কঠিন',
    ],
  };
  return labels[lang][clamp(level, 1, 5) - 1];
}

/**
 * Decline flag: true when the latest 3 thetas are all > DECLINE_GAP
 * below the mean of the 5 sessions before them. Needs 8+ sessions.
 * Returns 'watch' | 'steady' | 'not-enough-data'.
 */
export function trendFlag(
  history: { theta: number }[],
): 'watch' | 'steady' | 'not-enough-data' {
  if (history.length < DECLINE_RUN + 5) return 'not-enough-data';
  const recent = history.slice(-DECLINE_RUN);
  const baseline = history.slice(-DECLINE_RUN - 5, -DECLINE_RUN);
  const mean = baseline.reduce((s, h) => s + h.theta, 0) / baseline.length;
  const allBelow = recent.every((h) => h.theta < mean - DECLINE_GAP);
  return allBelow ? 'watch' : 'steady';
}

export const DOMAIN_LABELS: Record<Domain, { en: string; hi: string; as: string }> = {
  memory: { en: 'Memory', hi: 'याददाश्त', as: 'স্মৃতি' },
  attention: { en: 'Attention', hi: 'ध्यान', as: 'মনোযোগ' },
  routine: { en: 'Daily routine', hi: 'दिनचर्या', as: 'দৈনন্দিন কাম' },
  pattern: { en: 'Pattern', hi: 'पैटर्न', as: 'আৰ্হি' },
  language: { en: 'Language', hi: 'भाषा', as: 'ভাষা' },
  orientation: { en: 'Orientation', hi: 'दिशा-ज्ञान', as: 'অভিমুখ' },
};
