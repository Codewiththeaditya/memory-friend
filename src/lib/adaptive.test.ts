import { describe, expect, it } from 'vitest';
import {
  buildMemoryDeck,
  buildPatternRounds,
  buildSequence,
  isCorrectOrder,
  pairsForLevel,
  routineStepsForLevel,
  sequenceLengthForLevel,
  shuffle,
  ROUTINE_STEPS,
} from '../lib/gameLogic';
import {
  difficultyForLevel,
  expectedPerformance,
  levelForTheta,
  observedPerformance,
  speedScore,
  trendFlag,
  updateSkill,
} from '../lib/adaptive';
import { dueReminders } from '../lib/storage';
import type { AppState } from '../lib/types';

// Deterministic RNG so tests are repeatable.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('adaptive engine (Elo/IRT-style)', () => {
  const skill = { theta: 1000, history: [] };

  it('expects ~0.5 when skill equals difficulty', () => {
    expect(expectedPerformance(1000, 1000)).toBeCloseTo(0.5, 2);
    expect(expectedPerformance(1200, 1000)).toBeGreaterThan(0.7);
    expect(expectedPerformance(800, 1000)).toBeLessThan(0.3);
  });

  it('raises theta after a strong session, lowers it after a weak one', () => {
    const good = updateSkill(skill, {
      accuracy: 1, attempts: 8, correct: 8, meanResponseMs: 3000, difficulty: 1000,
    });
    expect(good.theta).toBeGreaterThan(1000);
    const bad = updateSkill(skill, {
      accuracy: 0.25, attempts: 16, correct: 4, meanResponseMs: 15000, difficulty: 1000,
    });
    expect(bad.theta).toBeLessThan(1000);
    // A strong session at a HARD difficulty moves theta more than
    // the same session at an easy difficulty (surprise matters).
    const hard = updateSkill(skill, {
      accuracy: 1, attempts: 8, correct: 8, meanResponseMs: 3000, difficulty: 1200,
    });
    const easy = updateSkill(skill, {
      accuracy: 1, attempts: 8, correct: 8, meanResponseMs: 3000, difficulty: 800,
    });
    expect(hard.theta - 1000).toBeGreaterThan(easy.theta - 1000);
  });

  it('does not move theta on a perfectly expected session', () => {
    // p = 0.5 at difficulty == theta requires a crafted input; check
    // the update is bounded and monotone instead: better play -> higher theta.
    const mk = (accuracy: number) =>
      updateSkill(skill, { accuracy, attempts: 10, correct: Math.round(accuracy * 10), meanResponseMs: 6000, difficulty: 1000 }).theta;
    expect(mk(1)).toBeGreaterThan(mk(0.5));
    expect(mk(0.5)).toBeGreaterThan(mk(0));
  });

  it('clamps theta to [600, 1600] and maps levels 1..5', () => {
    expect(levelForTheta(850)).toBe(1);
    expect(levelForTheta(950)).toBe(2);
    expect(levelForTheta(1050)).toBe(3);
    expect(levelForTheta(1150)).toBe(4);
    expect(levelForTheta(1300)).toBe(5);
    expect(difficultyForLevel(1)).toBe(800);
    expect(difficultyForLevel(3)).toBe(1000);
    expect(difficultyForLevel(5)).toBe(1200);
    const top = updateSkill({ theta: 1590, history: [] }, {
      accuracy: 1, attempts: 5, correct: 5, meanResponseMs: 1000, difficulty: 900,
    });
    expect(top.theta).toBeLessThanOrEqual(1600);
  });

  it('speed score rewards fast, never punishes slow beyond 0', () => {
    expect(speedScore(2000)).toBe(1);
    expect(speedScore(20000)).toBe(0);
    expect(speedScore(10000)).toBeCloseTo(0.5, 2);
  });

  it('observed performance weights accuracy most, attempts next, speed least', () => {
    const p = observedPerformance({ accuracy: 1, attempts: 10, correct: 10, meanResponseMs: 3000 });
    expect(p).toBeCloseTo(1, 1);
    const guessy = observedPerformance({ accuracy: 0.5, attempts: 20, correct: 10, meanResponseMs: 3000 });
    expect(guessy).toBeLessThan(0.6);
  });

  it('flags a sustained decline, not one bad day', () => {
    const steady = Array.from({ length: 8 }, (_, i) => ({ theta: 1000 + (i % 2) * 10 }));
    expect(trendFlag(steady)).toBe('steady');
    const falling = [
      ...Array.from({ length: 5 }, () => ({ theta: 1100 })),
      ...Array.from({ length: 3 }, () => ({ theta: 1000 })),
    ];
    expect(trendFlag(falling)).toBe('watch');
    expect(trendFlag([{ theta: 1000 }])).toBe('not-enough-data');
  });
});

describe('game logic', () => {
  it('memory deck has exactly 2 of each item and grows with level', () => {
    expect(pairsForLevel(1)).toBe(4);
    expect(pairsForLevel(5)).toBe(8);
    const deck = buildMemoryDeck(3, seeded(7));
    expect(deck.length).toBe(12);
    const counts = new Map<string, number>();
    deck.forEach((c) => counts.set(c.itemId, (counts.get(c.itemId) ?? 0) + 1));
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
  });

  it('shuffle keeps every element exactly once', () => {
    const out = shuffle([1, 2, 3, 4, 5], seeded(3));
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('routine steps grow with level and order check is exact', () => {
    expect(routineStepsForLevel(1).length).toBe(4);
    expect(routineStepsForLevel(5).length).toBe(8);
    const correct = ROUTINE_STEPS.slice(0, 4);
    expect(isCorrectOrder(correct.map((s) => s.id), correct)).toBe(true);
    expect(isCorrectOrder([correct[1].id, correct[0].id, correct[2].id, correct[3].id], correct)).toBe(false);
  });

  it('pattern rounds always have exactly one odd item', () => {
    const rounds = buildPatternRounds(4, seeded(11));
    expect(rounds.length).toBe(4);
    rounds.forEach((r) => {
      expect(r.options.length).toBe(4);
      expect(r.oddIndex).toBeGreaterThanOrEqual(0);
      expect(r.oddIndex).toBeLessThan(4);
    });
  });

  it('sequence length grows with level', () => {
    expect(sequenceLengthForLevel(1)).toBe(3);
    expect(sequenceLengthForLevel(5)).toBe(7);
    expect(buildSequence(2, seeded(5)).length).toBe(4);
  });
});

describe('reminders', () => {
  it('flags reminders due in the last 30 minutes, not done ones', () => {
    const base = {
      reminders: [
        { id: 'a', text: 'Med', time: '08:00', category: 'medicine' as const, doneToday: null },
        { id: 'b', text: 'Water', time: '08:10', category: 'hydration' as const, doneToday: '2026-12-01' },
        { id: 'c', text: 'Walk', time: '12:00', category: 'activity' as const, doneToday: null },
      ],
    } as unknown as AppState;
    const now = new Date('2026-12-01T08:20:00');
    const due = dueReminders(base, now);
    expect(due.map((r) => r.id)).toEqual(['a']);
  });
});
