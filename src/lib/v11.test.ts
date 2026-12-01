import { describe, expect, it } from 'vitest';
import { ASSAM_PACK, CONTENT_PACKS, getPack, validatePack } from '../lib/contentPacks';
import { buildDeckFromItems, pairsForLevel } from '../lib/gameLogic';
import { storiesFor } from '../lib/stories';
import {
  buildOrientationQuestions,
  seasonForMonth,
  timeOfDay,
} from '../lib/orientation';
import { activeDays, defaultState, hasEnoughDaysForTrend } from '../lib/storage';
import type { AppState, Lang } from '../lib/types';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('heritage content pack (v1.1)', () => {
  it('Assam pack is valid: 12 items, unique ids/emoji, named in EN/HI/AS', () => {
    expect(ASSAM_PACK.id).toBe('assam');
    expect(ASSAM_PACK.items.length).toBe(12);
    expect(validatePack(ASSAM_PACK)).toEqual([]);
    const ids = ASSAM_PACK.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The required heritage items are all present.
    for (const id of ['rhino', 'muga-silk', 'gamusa', 'hornbill', 'assam-tea', 'bihu-pepa', 'japi']) {
      expect(ids).toContain(id);
    }
  });

  it('a new pack can be added with no code change: getPack falls back to Assam', () => {
    expect(CONTENT_PACKS.map((p) => p.id)).toContain('assam');
    expect(getPack('manipur').id).toBe('assam'); // unknown id -> default pack
  });

  it('heritage deck uses only pack items, 2 of each, and grows with level', () => {
    const items = ASSAM_PACK.items.map((it) => ({ id: it.id, emoji: it.emoji, label: it.name.en }));
    const deck = buildDeckFromItems(items, 3, seeded(4));
    expect(deck.length).toBe(pairsForLevel(3) * 2);
    const counts = new Map<string, number>();
    deck.forEach((c) => counts.set(c.itemId, (counts.get(c.itemId) ?? 0) + 1));
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect([...counts.keys()].every((id) => items.some((i) => i.id === id))).toBe(true);
  });
});

describe('Story Recall stories (v1.1)', () => {
  it('3 stories in every language, same ids, 3-4 sentences, 3 valid questions each', () => {
    (['en', 'hi', 'as'] as Lang[]).forEach((lang) => {
      const stories = storiesFor(lang);
      expect(stories.length).toBe(3);
      expect(stories.map((s) => s.id)).toEqual(['tea-garden', 'bihu', 'family-visit']);
      stories.forEach((s) => {
        expect(s.sentences.length).toBeGreaterThanOrEqual(3);
        expect(s.sentences.length).toBeLessThanOrEqual(4);
        expect(s.sentences.every((x) => x.trim().length > 0)).toBe(true);
        expect(s.questions.length).toBe(3);
        s.questions.forEach((q) => {
          expect(q.options.length).toBe(3);
          expect(q.answerIndex).toBeGreaterThanOrEqual(0);
          expect(q.answerIndex).toBeLessThan(3);
          expect(new Set(q.options).size).toBe(3); // options are distinct
        });
      });
    });
  });
});

describe('Orientation questions (v1.1)', () => {
  it('uses the real date: 2026-12-01 is a Tuesday in December, winter, morning', () => {
    const qs = buildOrientationQuestions(new Date('2026-12-01T09:00:00'), 'en', seeded(2));
    expect(qs.length).toBe(4); // December has no festival in the map
    const byId = Object.fromEntries(qs.map((q) => [q.id, q]));
    expect(byId.day.options[byId.day.answerIndex]).toBe('Tuesday');
    expect(byId.time.options[byId.time.answerIndex]).toBe('Morning');
    expect(byId.month.options[byId.month.answerIndex]).toBe('December');
    expect(byId.season.options[byId.season.answerIndex]).toBe('Winter');
    expect(seasonForMonth(11)).toBe('winter');
    expect(timeOfDay(9)).toBe('morning');
    expect(timeOfDay(15)).toBe('afternoon');
    expect(timeOfDay(19)).toBe('evening');
    expect(timeOfDay(23)).toBe('night');
  });

  it('adds a festival question in April (Bohag Bihu) and January (Magh Bihu)', () => {
    const apr = buildOrientationQuestions(new Date('2026-04-14T15:00:00'), 'en', seeded(2));
    expect(apr.length).toBe(5);
    const fest = apr.find((q) => q.id === 'festival')!;
    expect(fest.options[fest.answerIndex]).toBe('Bohag Bihu');
    const jan = buildOrientationQuestions(new Date('2026-01-14T10:00:00'), 'en', seeded(2));
    const janFest = jan.find((q) => q.id === 'festival')!;
    expect(janFest.options[janFest.answerIndex]).toBe('Magh Bihu');
  });

  it('every question has 4 distinct options and a valid answer index', () => {
    const qs = buildOrientationQuestions(new Date('2026-12-01T09:00:00'), 'as', seeded(9));
    qs.forEach((q) => {
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex).toBeLessThan(4);
    });
  });
});

describe('settings + data sufficiency (v1.1)', () => {
  it('default settings are Medium text, high contrast off; new domains start at 1000', () => {
    const state = defaultState();
    expect(state.settings).toEqual({ textSize: 'medium', highContrast: false });
    expect(state.skills.language.theta).toBe(1000);
    expect(state.skills.orientation.theta).toBe(1000);
  });

  it('trend needs 3 active days: 1 day is not enough, 3 days is', () => {
    const mk = (dates: string[]) =>
      ({
        sessions: dates.map((d, i) => ({ id: `s${i}`, createdAt: `${d}T10:00:00.000Z` })),
      }) as unknown as AppState;
    expect(activeDays(mk(['2026-12-01', '2026-12-01']))).toBe(1);
    expect(hasEnoughDaysForTrend(mk(['2026-12-01', '2026-12-01']))).toBe(false);
    expect(activeDays(mk(['2026-12-01', '2026-12-02', '2026-12-03']))).toBe(3);
    expect(hasEnoughDaysForTrend(mk(['2026-12-01', '2026-12-02', '2026-12-03']))).toBe(true);
  });

  it('no sessions means 0 active days and no trend', () => {
    const empty = { sessions: [] } as unknown as AppState;
    expect(activeDays(empty)).toBe(0);
    expect(hasEnoughDaysForTrend(empty)).toBe(false);
  });
});

describe('heritage wiring into existing games (v1.1)', () => {
  it('pattern rounds include the heritage groups when all groups are used', async () => {
    const { buildPatternRounds } = await import('../lib/gameLogic');
    const rounds = buildPatternRounds(8, seeded(6));
    expect(rounds.length).toBe(8);
    const labels = rounds.flatMap((r) => r.options.map((o) => o.label));
    expect(labels).toContain('Muga Silk');
    expect(labels).toContain('Kaziranga Rhino');
  });

  it('season mapping covers every month', () => {
    expect([0, 1, 11].map(seasonForMonth)).toEqual(['winter', 'winter', 'winter']);
    expect([2, 3, 4, 5].map(seasonForMonth)).toEqual(['summer', 'summer', 'summer', 'summer']);
    expect([6, 7, 8].map(seasonForMonth)).toEqual(['rainy', 'rainy', 'rainy']);
    expect([9, 10].map(seasonForMonth)).toEqual(['autumn', 'autumn']);
  });

  it('story questions never repeat the same question text within a story', () => {
    (['en', 'hi', 'as'] as Lang[]).forEach((lang) => {
      storiesFor(lang).forEach((s) => {
        const qs = s.questions.map((q) => q.question);
        expect(new Set(qs).size).toBe(qs.length);
      });
    });
  });

  it('heritage deck at level 1 uses 4 pairs and level 5 uses 8', () => {
    const items = ASSAM_PACK.items.map((it) => ({ id: it.id, emoji: it.emoji, label: it.name.en }));
    expect(buildDeckFromItems(items, 1, seeded(1)).length).toBe(8);
    expect(buildDeckFromItems(items, 5, seeded(1)).length).toBe(16);
  });

  it('orientation time-of-day boundaries are morning 5, afternoon 12, evening 17, night 21', () => {
    expect(timeOfDay(4)).toBe('night');
    expect(timeOfDay(5)).toBe('morning');
    expect(timeOfDay(11)).toBe('morning');
    expect(timeOfDay(12)).toBe('afternoon');
    expect(timeOfDay(16)).toBe('afternoon');
    expect(timeOfDay(17)).toBe('evening');
    expect(timeOfDay(20)).toBe('evening');
    expect(timeOfDay(21)).toBe('night');
  });
});
