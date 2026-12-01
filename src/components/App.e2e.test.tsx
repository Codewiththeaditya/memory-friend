// @vitest-environment jsdom
// ---------------------------------------------------------------------------
// DOM-level playthrough of the real App: render, click through every
// screen and every game to its "Well done" finish, use reminders, and
// check localStorage for the recorded sessions + adaptive updates.
// This runs in jsdom because the sandbox Chromium refuses to start
// ("Hatch WebGL domain policy is required for browser startup"), so a
// real-browser run is documented in scripts/e2e-cdp.mjs for Aditya
// to run on his own machine instead.
// ---------------------------------------------------------------------------
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../App';
import { STORAGE_KEY } from '../lib/storage';

// Tell React this test env supports act() (silences the warning).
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

function clickButton(matcher: (b: HTMLButtonElement) => boolean): boolean {
  const btn = [...container.querySelectorAll('button')].find(matcher);
  if (!btn) return false;
  act(() => btn.click());
  return true;
}

function clickByText(text: string): boolean {
  return clickButton((b) => b.textContent?.includes(text) ?? false);
}

function text(): string {
  // jsdom has no layout engine, so innerText is undefined — use textContent.
  return container.textContent ?? '';
}

function stored() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

describe('patient app playthrough', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    renderApp();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('home renders, language switch works, disclaimer is visible', () => {
    expect(text()).toContain('Memory Friend');
    expect(text()).toContain('Memory Match');
    expect(text()).toContain('does not diagnose');
    expect(clickByText('हिन्दी')).toBe(true);
    expect(text()).toContain('खेल');
    expect(clickByText('English')).toBe(true);
    expect(text()).toContain('Games');
    expect(stored().reminders.length).toBe(6);
  });

  it('plays all five games to completion and records 5 sessions', () => {
    // --- Memory Match: flip unknown cards, remember emoji by card index.
    //     When a flipped card matches one seen before, play that pair.
    //     (Closed cards only show ❓, so pairs can only be found by index.)
    expect(clickByText('Memory Match')).toBe(true);
    expect(container.querySelector('.memory-grid')).not.toBeNull();
    const known = new Map<string, number>(); // emoji(+label) -> card index
    const knownIdx = new Set<number>();
    for (let turn = 0; turn < 60 && !text().includes('Well done'); turn++) {
      const all = [...container.querySelectorAll<HTMLButtonElement>('.memory-card')];
      const open = all.filter((c) => !c.classList.contains('matched'));
      if (!open.length) break;
      // Pick the first card we have never seen.
      const first = open.find((c) => !knownIdx.has(all.indexOf(c))) ?? open[0];
      const firstIdx = all.indexOf(first);
      act(() => first.click());
      advance(200);
      const emoji = first.textContent?.trim() ?? '';
      const partnerIdx = known.get(emoji);
      if (partnerIdx !== undefined && partnerIdx !== firstIdx) {
        act(() => all[partnerIdx].click());
        advance(200);
        known.delete(emoji);
        knownIdx.delete(partnerIdx);
        knownIdx.delete(firstIdx);
      } else {
        known.set(emoji, firstIdx);
        knownIdx.add(firstIdx);
        // Flip a second unknown card.
        const rest = open.filter((c) => all.indexOf(c) !== firstIdx && !knownIdx.has(all.indexOf(c)));
        const second = rest[0] ?? open.find((c) => all.indexOf(c) !== firstIdx);
        if (second) {
          const secondIdx = all.indexOf(second);
          act(() => second.click());
          advance(300);
          const emoji2 = second.textContent?.trim() ?? '';
          if (emoji2 === emoji) {
            known.delete(emoji);
            knownIdx.delete(firstIdx);
            knownIdx.delete(secondIdx);
          } else {
            known.set(emoji2, secondIdx);
            knownIdx.add(secondIdx);
          }
        }
      }
      advance(1400);
    }
    expect(text()).toContain('Well done');
    expect(clickByText('Home')).toBe(true);

    // --- Sequence Recall: tap colours until 3 rounds finish --------------
    expect(clickByText('Sequence Recall')).toBe(true);
    expect(container.querySelector('.sequence-grid')).not.toBeNull();
    for (let i = 0; i < 25 && !text().includes('Well done'); i++) {
      advance(8000);
      const btns = [...container.querySelectorAll<HTMLButtonElement>('.sequence-btn:not([disabled])')];
      if (btns.length) act(() => btns[i % btns.length].click());
      advance(1200);
    }
    expect(text()).toContain('Well done');
    expect(clickByText('Home')).toBe(true);

    // --- Routine Recall: tap all steps, check, repeat ---------------------
    expect(clickByText('Daily Routine Recall')).toBe(true);
    for (let r = 0; r < 4 && !text().includes('Well done'); r++) {
      for (let i = 0; i < 10; i++) {
        const opts = [...container.querySelectorAll<HTMLButtonElement>('.routine-options .btn')];
        if (!opts.length) break;
        act(() => opts[0].click());
      }
      clickByText('Done');
      advance(500);
    }
    expect(text()).toContain('Well done');
    expect(clickByText('Home')).toBe(true);

    // --- Pattern Recognition: try options until the odd one is found -------
    expect(clickByText('Pattern Recognition')).toBe(true);
    for (let i = 0; i < 40 && !text().includes('Well done'); i++) {
      const cards = [...container.querySelectorAll<HTMLButtonElement>('.pattern-card')];
      if (cards.length) act(() => cards[i % cards.length].click());
      advance(1300);
    }
    expect(text()).toContain('Well done');
    expect(clickByText('Home')).toBe(true);

    // --- Family Recall: try names until the right one, 5 rounds ------------
    expect(clickByText('Family Photo Recall')).toBe(true);
    for (let i = 0; i < 40 && !text().includes('Well done'); i++) {
      const opts = [...container.querySelectorAll<HTMLButtonElement>('.family-options .btn')];
      if (opts.length) act(() => opts[i % opts.length].click());
      advance(1300);
    }
    expect(text()).toContain('Well done');

    // --- Sessions + adaptive state -----------------------------------------
    const state = stored();
    expect(state.sessions.length).toBe(5);
    expect([...new Set(state.sessions.map((s: { game: string }) => s.game))].sort()).toEqual([
      'family', 'memory', 'pattern', 'routine', 'sequence',
    ]);
    expect(state.sessions.every((s: { synced: boolean }) => s.synced === false)).toBe(true);
    expect(Object.values(state.skills).some((s: unknown) => (s as { theta: number }).theta !== 1000)).toBe(true);
  });

  it('reminders: add, tick done, delete; progress shows the sessions', () => {
    // Play one game quickly (pattern) so progress has data.
    expect(clickByText('Pattern Recognition')).toBe(true);
    for (let i = 0; i < 40 && !text().includes('Well done'); i++) {
      const cards = [...container.querySelectorAll<HTMLButtonElement>('.pattern-card')];
      if (cards.length) act(() => cards[i % cards.length].click());
      advance(1300);
    }
    expect(clickByText('Home')).toBe(true);

    expect(clickByText('Reminders')).toBe(true);
    // First input in the add-reminder form is the text input
    // (the time input comes second; it has no type="text" attribute).
    const input = container.querySelector<HTMLInputElement>('.add-reminder input')!;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      setter.call(input, 'E2E test reminder');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(clickByText('Add reminder')).toBe(true);
    expect(stored().reminders.some((r: { text: string }) => r.text === 'E2E test reminder')).toBe(true);

    const row = [...container.querySelectorAll('.reminder-list .reminder-row')].find((r) =>
      r.textContent?.includes('E2E test reminder'),
    )!;
    const doneBtn = [...row.querySelectorAll('button')].find((b) => b.textContent?.includes('Mark done'))!;
    act(() => doneBtn.click());
    const today = new Date().toISOString().slice(0, 10);
    expect(
      stored().reminders.find((r: { text: string }) => r.text === 'E2E test reminder')?.doneToday,
    ).toBe(today);

    // Re-query after the toggle re-render: the due-now banner also uses
    // .reminder-row, so scope to the list row (which carries the delete button).
    const rowAfter = [...container.querySelectorAll('.reminder-list .reminder-row')].find((r) =>
      r.textContent?.includes('E2E test reminder'),
    )!;
    const delBtn = [...rowAfter.querySelectorAll('button')].find((b) => b.textContent?.includes('🗑'))!;
    act(() => delBtn.click());
    expect(stored().reminders.some((r: { text: string }) => r.text === 'E2E test reminder')).toBe(false);

    expect(clickByText('Home')).toBe(true);
    expect(clickByText('My Progress')).toBe(true);
    expect(text()).toContain('1 games played');
    expect(text()).toContain('Level');
  });

  it('family member can be added without a photo', () => {
    expect(clickByText('Family Photo Recall')).toBe(true);
    expect(clickByText('Add a family member')).toBe(true);
    const inputs = [...container.querySelectorAll<HTMLInputElement>('.add-person input[type="text"], .add-person input:not([type])')];
    // The form has two text inputs (name, relation) then a file input.
    const textInputs = [...container.querySelectorAll<HTMLInputElement>('.add-person input')].filter(
      (i) => i.type !== 'file',
    );
    expect(textInputs.length).toBe(2);
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      setter.call(textInputs[0], 'Test Aunty');
      textInputs[0].dispatchEvent(new Event('input', { bubbles: true }));
      setter.call(textInputs[1], 'Aunt');
      textInputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    });
    void inputs;
    const addBtns = [...container.querySelectorAll<HTMLButtonElement>('.add-person button')];
    expect(addBtns.length).toBe(1);
    act(() => addBtns[0].click());
    expect(stored().family.some((p: { name: string }) => p.name === 'Test Aunty')).toBe(true);
  });
});
