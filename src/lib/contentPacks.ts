// ---------------------------------------------------------------------------
// Content packs — heritage content as DATA, not hard-coded game strings.
// ---------------------------------------------------------------------------
// Idea (from the novelty plan, N4): games read their items from a
// ContentPack. The Assam pack ships first; a Manipur, Meghalaya or
// Mizoram pack is added later by adding ONE object to CONTENT_PACKS —
// no component or game-logic change is needed. A caregiver can also
// add a family pack (their own photos, words, songs) the same way.
//
// Each item carries its name in English, Hindi and Assamese, an emoji
// symbol (no external images, so the pack works fully offline) and a
// category used by Pattern Recognition. All names are original
// descriptions of well-known Assamese things — no text was copied
// from any other project.
// ---------------------------------------------------------------------------
import type { Lang } from './types';

export interface ContentItem {
  id: string;
  emoji: string;
  category: 'animal' | 'bird' | 'craft' | 'clothing' | 'food' | 'drink' | 'music' | 'flower' | 'plant';
  name: Record<Lang, string>;
}

export interface ContentPack {
  /** Stable id, e.g. 'assam'. */
  id: string;
  /** Human name of the state / region the pack is about. */
  state: string;
  /** Which NER language the pack's Assamese names are in. */
  language: string;
  items: ContentItem[];
}

export const ASSAM_PACK: ContentPack = {
  id: 'assam',
  state: 'Assam',
  language: 'Assamese',
  items: [
    { id: 'rhino', emoji: '🦏', category: 'animal', name: { en: 'Kaziranga Rhino', hi: 'काज़ीरंगा गैंडा', as: 'কাজিৰঙা গঁড়' } },
    { id: 'muga-silk', emoji: '🧵', category: 'craft', name: { en: 'Muga Silk', hi: 'मूंगा रेशम', as: 'মুগা চিল্ক' } },
    { id: 'gamusa', emoji: '🟥', category: 'clothing', name: { en: 'Gamusa', hi: 'गमछा', as: 'গামোচা' } },
    { id: 'hornbill', emoji: '🦜', category: 'bird', name: { en: 'Hornbill', hi: 'धनेश', as: 'ধনেশ' } },
    { id: 'assam-tea', emoji: '🍵', category: 'drink', name: { en: 'Assam Tea', hi: 'असम चाय', as: 'অসম চাহ' } },
    { id: 'bihu-pepa', emoji: '🪈', category: 'music', name: { en: 'Bihu Pepa', hi: 'बिहू पेंपा', as: 'বিহু পেঁপা' } },
    { id: 'japi', emoji: '👒', category: 'clothing', name: { en: 'Japi Hat', hi: 'जापी टोपी', as: 'জাপি' } },
    { id: 'orchid', emoji: '🌸', category: 'flower', name: { en: 'Orchid', hi: 'ऑर्किड', as: 'কপৌ ফুল' } },
    { id: 'mango', emoji: '🥭', category: 'food', name: { en: 'Mango', hi: 'आम', as: 'আম' } },
    { id: 'rice', emoji: '🍚', category: 'food', name: { en: 'Rice', hi: 'चावल', as: 'ভাত' } },
    { id: 'fish', emoji: '🐟', category: 'animal', name: { en: 'Fish', hi: 'मछली', as: 'মাছ' } },
    { id: 'tea-garden', emoji: '🌿', category: 'plant', name: { en: 'Tea Garden', hi: 'चाय बागान', as: 'চাহ বাগিচা' } },
  ],
};

/** All packs the app knows about. Add a new pack here — nothing else changes. */
export const CONTENT_PACKS: ContentPack[] = [ASSAM_PACK];

export function getPack(id: string): ContentPack {
  return CONTENT_PACKS.find((p) => p.id === id) ?? ASSAM_PACK;
}

/** Validate a pack: unique ids, unique emoji, every item named in all 3 languages. */
export function validatePack(pack: ContentPack): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const emojis = new Set<string>();
  for (const item of pack.items) {
    if (ids.has(item.id)) problems.push(`duplicate id: ${item.id}`);
    ids.add(item.id);
    if (emojis.has(item.emoji)) problems.push(`duplicate emoji: ${item.emoji}`);
    emojis.add(item.emoji);
    (['en', 'hi', 'as'] as Lang[]).forEach((lang) => {
      if (!item.name[lang]?.trim()) problems.push(`missing ${lang} name: ${item.id}`);
    });
  }
  return problems;
}
