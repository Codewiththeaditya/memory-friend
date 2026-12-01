// Pure, testable game logic (no React, no DOM) so the games can be
// verified by unit tests and explained in a viva without a browser.

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --- Memory Match ---------------------------------------------------------
// Culturally familiar items: fruit, vegetables, food and household
// objects common in NER homes. Emoji tiles — no external images, so
// the game works fully offline.
export const MEMORY_ITEMS = [
  { id: 'mango', emoji: '🥭', label: 'Mango' },
  { id: 'banana', emoji: '🍌', label: 'Banana' },
  { id: 'rice', emoji: '🍚', label: 'Rice' },
  { id: 'tea', emoji: '🍵', label: 'Tea' },
  { id: 'chilli', emoji: '🌶️', label: 'Chilli' },
  { id: 'potato', emoji: '🥔', label: 'Potato' },
  { id: 'apple', emoji: '🍎', label: 'Apple' },
  { id: 'lamp', emoji: '🪔', label: 'Lamp' },
  { id: 'flower', emoji: '🌸', label: 'Flower' },
  { id: 'fish', emoji: '🐟', label: 'Fish' },
  { id: 'orange', emoji: '🍊', label: 'Orange' },
  { id: 'pot', emoji: '🫖', label: 'Teapot' },
] as const;

export interface MemoryCard {
  uid: number;
  itemId: string;
  emoji: string;
  label: string;
}

/** Pairs for a level: L1=4, L2=5, L3=6, L4/L5=8. Deck is 2x pairs, shuffled. */
export function pairsForLevel(level: number): number {
  return [4, 5, 6, 8, 8][Math.min(Math.max(level, 1), 5) - 1];
}

export function buildMemoryDeck(level: number, rand = Math.random): MemoryCard[] {
  const items = shuffle([...MEMORY_ITEMS], rand).slice(0, pairsForLevel(level));
  const cards = items.flatMap((it) => [
    { itemId: it.id, emoji: it.emoji, label: it.label },
    { itemId: it.id, emoji: it.emoji, label: it.label },
  ]);
  return shuffle(cards, rand).map((c, i) => ({ ...c, uid: i }));
}

/**
 * Heritage deck — Memory Match played with a content pack instead of
 * the everyday items. The deck is built from the pack's items, named
 * in the player's language. Adding a new pack needs no change here:
 * pass a different pack's items.
 */
export function buildDeckFromItems(
  items: { id: string; emoji: string; label: string }[],
  level: number,
  rand = Math.random,
): MemoryCard[] {
  const chosen = shuffle([...items], rand).slice(0, pairsForLevel(level));
  const cards = chosen.flatMap((it) => [
    { itemId: it.id, emoji: it.emoji, label: it.label },
    { itemId: it.id, emoji: it.emoji, label: it.label },
  ]);
  return shuffle(cards, rand).map((c, i) => ({ ...c, uid: i }));
}

// --- Daily Routine Recall -------------------------------------------------
export interface RoutineStep {
  id: string;
  emoji: string;
  label: string;
}
export const ROUTINE_STEPS: RoutineStep[] = [
  { id: 'wake', emoji: '🌅', label: 'Wake up' },
  { id: 'brush', emoji: '🪥', label: 'Brush teeth' },
  { id: 'wash', emoji: '🚿', label: 'Wash face' },
  { id: 'breakfast', emoji: '🍳', label: 'Eat breakfast' },
  { id: 'medicine', emoji: '💊', label: 'Take medicine' },
  { id: 'walk', emoji: '🚶', label: 'Morning walk' },
  { id: 'lunch', emoji: '🍛', label: 'Eat lunch' },
  { id: 'rest', emoji: '😴', label: 'Rest in the afternoon' },
];

/** Steps for a level: L1=4, L2=5, L3=6, L4=7, L5=8 (first N of the day). */
export function routineStepsForLevel(level: number): RoutineStep[] {
  const n = Math.min(3 + level, ROUTINE_STEPS.length);
  return ROUTINE_STEPS.slice(0, n);
}

export function isCorrectOrder(chosen: string[], correct: RoutineStep[]): boolean {
  return chosen.length === correct.length && chosen.every((id, i) => id === correct[i].id);
}

// --- Pattern & Object Recognition -----------------------------------------
export interface PatternRound {
  options: { emoji: string; label: string }[];
  oddIndex: number; // index of the item that does not belong
  hint: string;
}

const PATTERN_GROUPS: { members: { emoji: string; label: string }[]; odd: { emoji: string; label: string }; hint: string }[] = [
  {
    members: [
      { emoji: '🍎', label: 'Apple' },
      { emoji: '🍌', label: 'Banana' },
      { emoji: '🥭', label: 'Mango' },
    ],
    odd: { emoji: '🥔', label: 'Potato' },
    hint: 'Three are fruits — one is a vegetable.',
  },
  {
    members: [
      { emoji: '🐶', label: 'Dog' },
      { emoji: '🐱', label: 'Cat' },
      { emoji: '🐄', label: 'Cow' },
    ],
    odd: { emoji: '🐟', label: 'Fish' },
    hint: 'Three live on land — one lives in water.',
  },
  {
    members: [
      { emoji: '🌹', label: 'Rose' },
      { emoji: '🌻', label: 'Sunflower' },
      { emoji: '🌸', label: 'Cherry blossom' },
    ],
    odd: { emoji: '🌶️', label: 'Chilli' },
    hint: 'Three are flowers — one is a vegetable.',
  },
  {
    members: [
      { emoji: '🍚', label: 'Rice' },
      { emoji: '🍞', label: 'Bread' },
      { emoji: '🍜', label: 'Noodles' },
    ],
    odd: { emoji: '🍵', label: 'Tea' },
    hint: 'Three are foods to eat — one is a drink.',
  },
  {
    members: [
      { emoji: '☀️', label: 'Sun' },
      { emoji: '🌙', label: 'Moon' },
      { emoji: '⭐', label: 'Star' },
    ],
    odd: { emoji: '☁️', label: 'Cloud' },
    hint: 'Three shine in the sky — one is a cloud.',
  },
  {
    members: [
      { emoji: '🚗', label: 'Car' },
      { emoji: '🚌', label: 'Bus' },
      { emoji: '🚲', label: 'Bicycle' },
    ],
    odd: { emoji: '✈️', label: 'Aeroplane' },
    hint: 'Three travel on the road — one flies.',
  },
  // Heritage groups (v1.1, Assam content pack): Assam crafts/clothing
  // vs a fruit, and Assam foods vs an animal.
  {
    members: [
      { emoji: '🧵', label: 'Muga Silk' },
      { emoji: '🟥', label: 'Gamusa' },
      { emoji: '👒', label: 'Japi Hat' },
    ],
    odd: { emoji: '🥭', label: 'Mango' },
    hint: 'Three are Assam crafts and clothing — one is a fruit.',
  },
  {
    members: [
      { emoji: '🍵', label: 'Assam Tea' },
      { emoji: '🥭', label: 'Mango' },
      { emoji: '🍚', label: 'Rice' },
    ],
    odd: { emoji: '🦏', label: 'Kaziranga Rhino' },
    hint: 'Three are foods and drink — one is an animal.',
  },
];

/** Build N rounds: members + odd shuffled, odd position recorded. */
export function buildPatternRounds(count: number, rand = Math.random): PatternRound[] {
  return shuffle([...PATTERN_GROUPS], rand)
    .slice(0, count)
    .map((g) => {
      const options = shuffle([...g.members, g.odd], rand);
      return {
        options,
        oddIndex: options.findIndex((o) => o.label === g.odd.label),
        hint: g.hint,
      };
    });
}

// --- Sequence Recall ------------------------------------------------------
export const SEQUENCE_COLOURS = [
  { id: 0, name: 'Red', emoji: '🔴', freq: 330, css: '#e74c3c' },
  { id: 1, name: 'Green', emoji: '🟢', freq: 392, css: '#27ae60' },
  { id: 2, name: 'Blue', emoji: '🔵', freq: 440, css: '#2980b9' },
  { id: 3, name: 'Yellow', emoji: '🟡', freq: 494, css: '#f1c40f' },
] as const;

/** Sequence length grows with level: L1=3 … L5=7. */
export function sequenceLengthForLevel(level: number): number {
  return 2 + Math.min(Math.max(level, 1), 5);
}

export function buildSequence(level: number, rand = Math.random): number[] {
  const n = sequenceLengthForLevel(level);
  return Array.from({ length: n }, () => Math.floor(rand() * 4));
}
