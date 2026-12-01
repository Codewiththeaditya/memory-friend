// @vitest-environment jsdom
// ---------------------------------------------------------------------------
// v1.1 playthrough: heritage tiles, Story Recall, Orientation, settings
// and the data-sufficiency rule — all in the real App, in jsdom.
// (Same sandbox limitation as the v1.0 e2e test: a real-browser run
// is in scripts/e2e-cdp.mjs for Aditya to run on his own machine.)
// ---------------------------------------------------------------------------
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../App';
import { STORAGE_KEY } from '../lib/storage';
import { ASSAM_PACK } from '../lib/contentPacks';
import { storiesFor } from '../lib/stories';
import { buildOrientationQuestions } from '../lib/orientation';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement;

function renderApp() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(<App />);
  });
}

function cleanup() {
  act(() => root?.unmount());
  root = null;
  container.remove();
}

function clickByText(text: string): boolean {
  const btn = [...container.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
  if (!btn) return false;
  act(() => btn.click());
  return true;
}

function text(): string {
  return container.textContent ?? '';
}

function stored() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
}

describe('v1.1 playthrough', () => {
  beforeEach(() => {
    localStorage.clear();
    renderApp();
  });
  afterEach(() => {
    cleanup();
  });

  it('home shows 7 games; text size + high contrast persist', () => {
    expect(text()).toContain('Story Recall');
    expect(text()).toContain('Orientation');
    expect(container.querySelectorAll('.game-card').length).toBe(7);

    expect(clickByText('Large')).toBe(true);
    expect(stored().settings.textSize).toBe('large');
    expect(container.querySelector('.app.text-large')).not.toBeNull();

    expect(clickByText('High contrast')).toBe(true);
    expect(stored().settings.highContrast).toBe(true);
    expect(container.querySelector('.app.high-contrast')).not.toBeNull();
  });

  it('heritage tiles in Memory Match use only Assam pack items', () => {
    expect(clickByText('Memory Match')).toBe(true);
    expect(clickByText('Heritage tiles')).toBe(true);
    const heritageBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Heritage tiles'),
    );
    expect(heritageBtn?.getAttribute('aria-pressed')).toBe('true');
    // Flip the first card: its emoji must be from the Assam pack.
    const first = container.querySelector<HTMLButtonElement>('.memory-card')!;
    act(() => first.click());
    const shown = first.textContent ?? '';
    expect(ASSAM_PACK.items.some((it) => shown.includes(it.emoji))).toBe(true);
  });

  it('plays Story Recall and Orientation to completion; progress hides the trend at <3 days', () => {
    // --- Story Recall: answer every question correctly ----------------
    expect(clickByText('Story Recall')).toBe(true);
    expect(clickByText('Start the questions')).toBe(true);
    const story = storiesFor('en')[0];
    for (let qi = 0; qi < story.questions.length; qi++) {
      const q = story.questions[qi];
      const correctText = q.options[q.answerIndex];
      const btn = [...container.querySelectorAll<HTMLButtonElement>('.story-questions .btn-big')].find(
        (b) => b.textContent?.trim() === correctText,
      );
      expect(btn).toBeDefined();
      act(() => btn!.click());
      const nextBtn = [...container.querySelectorAll<HTMLButtonElement>('.story-questions .btn-wide')].find((b) =>
        /Next|Finish/.test(b.textContent ?? ''),
      );
      expect(nextBtn).toBeDefined();
      act(() => nextBtn!.click());
    }
    expect(text()).toContain('Well done');
    expect(clickByText('Home')).toBe(true);

    // --- Orientation: answer from the real date, in the player's language
    expect(clickByText('Orientation')).toBe(true);
    const questions = buildOrientationQuestions(new Date(), 'en');
    for (let qi = 0; qi < questions.length; qi++) {
      const q = questions[qi];
      const correctText = q.options[q.answerIndex];
      const btn = [...container.querySelectorAll<HTMLButtonElement>('.family-options .btn-big')].find(
        (b) => b.textContent?.trim() === correctText,
      );
      expect(btn).toBeDefined();
      act(() => btn!.click());
      const nextBtn = [...container.querySelectorAll<HTMLButtonElement>('.btn-wide')].find((b) =>
        /Next|Finish/.test(b.textContent ?? ''),
      );
      expect(nextBtn).toBeDefined();
      act(() => nextBtn!.click());
    }
    expect(text()).toContain('Well done');

    // --- Sessions + new domains ----------------------------------------
    const state = stored();
    expect(state.sessions.length).toBe(2);
    expect([...new Set(state.sessions.map((s: { game: string }) => s.game))].sort()).toEqual([
      'orientation',
      'story',
    ]);
    expect([...new Set(state.sessions.map((s: { domain: string }) => s.domain))].sort()).toEqual([
      'language',
      'orientation',
    ]);
    expect(state.skills.language.theta).not.toBe(1000);
    expect(state.skills.orientation.theta).not.toBe(1000);

    // --- Data sufficiency: 1 active day -> no trend shown -------------
    expect(clickByText('Home')).toBe(true);
    expect(clickByText('My Progress')).toBe(true);
    expect(text()).toContain('Not enough days yet');
    expect(text()).toContain('3 different days');
    expect(container.querySelector('.trend-bar')).toBeNull();
    expect(text()).toContain('Language');
    expect(text()).toContain('Orientation');
  });
});
