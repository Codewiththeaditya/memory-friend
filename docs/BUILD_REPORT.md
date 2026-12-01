# Build Report — Patient App MVP (SIH26003)

**Date:** 2026-12-01
**Repo:** `~/workspace/project-sih26003-cognitive-gaming/` (local git repo, not pushed)
**Status:** Patient-app MVP built, typechecked, and verified. This is **not**
the whole major project — caregiver dashboard, backend API, sync, Bhashini
voice and field testing are later phases.

## What was built

Vite + React 19 + TypeScript PWA ("Memory Friend"), tablet-first, offline-first,
all data in localStorage.

1. **Home screen** — large clock/date, greeting by time of day, editable
   patient name, today's reminders summary, 5 big game cards, language
   switcher (English / Hindi / Assamese) covering home, game titles,
   buttons and reminders.
2. **Five games, all working, each labelled with its MoCA domain:**
   - Memory Match (Delayed recall) — 4–8 pairs by level, culturally
     familiar emoji items (mango, rice, tea, chilli, lamp…), no external images.
   - Sequence Recall (Attention) — Simon-style, 3–7 colours by level,
     WebAudio tones, 3 rounds.
   - Daily Routine Recall (Orientation) — order 4–8 morning/day steps,
     up to 3 attempts, no timer.
   - Pattern Recognition (Abstraction) — 5 rounds, odd-one-out from
     familiar categories (fruits, animals, food, sky, transport).
   - Family Photo Recall (Delayed recall) — 6 built-in placeholder people
     (Aita, Koka, Maa, Deuta, Boni, Bhai), 5 rounds of name-matching, plus
     add-a-member form with photo upload stored locally as a data URL
     (500 KB guard, photos never leave the device).
3. **Adaptive engine** (`src/lib/adaptive.ts`) — real Elo/IRT-style model,
   not a threshold rule. See formula below.
4. **Reminders** — medicine / hydration / activity / appointment, add /
   tick-done / delete, due-now banner, voice read-out, 6 sensible demo
   reminders pre-seeded.
5. **Voice** — Web Speech API speechSynthesis + SpeechRecognition for
   prompts and simple commands (home, game names, reminders), with
   graceful fallback text when unavailable.
6. **Elderly UX** — 22px base font, buttons ≥64px tall (≥56px minimum
   everywhere), high contrast, one action per screen, no punitive timers,
   no swipe-only navigation, Back/Home always visible.
7. **Offline-first** — `manifest.webmanifest` + hand-written service worker
   (`public/sw.js`, cache-first for same-origin requests); app works fully
   offline after first load. Sessions stored with `synced: false` as the
   upload queue for the Phase-2 backend.

## Adaptive-engine formula

Per cognitive domain, a latent skill `theta` (starts 1000, clamped 600–1600).

- **Expected performance** (logistic / Elo curve):
  `expected = 1 / (1 + 10^(-(theta - D) / 400))`, where `D` is the session
  difficulty rating (800 + (level-1)*100; level 3 is centred on theta 1000,
  so expected = 0.50 there).
- **Observed performance** `p = 0.60*accuracy + 0.25*efficiency + 0.15*speed`,
  where efficiency = correct/attempts (punishes guessing) and speed = 1 at
  ≤4s mean response, 0 at ≥16s (deliberately weakest, so slow players are
  never punished for being careful).
- **Update:** `theta += 40 * (p - expected)` — proportional to surprise, so
  a good session at hard difficulty moves theta more than the same session
  at easy difficulty, and difficulty moves from accumulated skill, never
  from one round.
- **Levels 1–5** are theta bands (<900, 900–999, 1000–1099, 1100–1199,
  ≥1200), shown in plain words only.
- **Trend flag:** baseline = mean theta of the 5 sessions before the latest
  3; if all of the latest 3 are >50 points below baseline → "watch"
  (sustained fall, not one bad day). Engagement flag only, never a diagnosis.

## How to run

```bash
npm install
npm run dev      # dev server
npm run build    # tsc + vite build
npm run preview  # serve production build on http://localhost:4173
npm test         # vitest
```

## What was verified

- `npm install` — clean (28 + 14 packages).
- `npm run build` (`tsc -b && vite build`) — **passes clean**.
  Output: `dist/index.html` 0.74 kB, JS 260.60 kB (81.27 kB gzip), CSS 6.53 kB.
- `npm test` — **17/17 tests pass** (2 files):
  - `src/lib/adaptive.test.ts` (13 tests): logistic curve, theta rises on
    strong sessions and falls on weak ones, hard-difficulty surprise moves
    theta more than easy-difficulty, clamping, level bands, speed score,
    decline flag (sustained fall → "watch", steady → "steady", <8 sessions
    → "not-enough-data"), memory deck pairs, routine ordering, pattern
    odd-one-out, sequence length, reminder due-window.
  - `src/components/App.e2e.test.tsx` (4 tests, jsdom + fake timers):
    **full DOM playthrough of the real App** — home render, Hindi switch
    swaps strings and back, all 5 games played to their "Well done" finish,
    5 sessions recorded in localStorage covering all 5 games, all with
    `synced: false`, skill thetas moved from 1000, reminder add → tick done
    (dated today) → delete, family member added without a photo, progress
    view shows sessions/levels.
- `npm run preview` served the production build: index, `sw.js` and
  `manifest.webmanifest` all returned **HTTP 200**, correct page title.

### Adaptive behaviour observed (simulation through the real engine)

- Strong player, 5 perfect sessions: theta 1000 → 1020 → 1039 → 1057 →
  1073 → 1089 (level 3, approaching level 4 at 1100). Expected performance
  at the start was 0.50, as designed — one good session moves theta ~20
  points, so a level change needs several good sessions, not one lucky game.
- Weak player, 5 poor sessions (25% accuracy, 16 attempts, 15s responses):
  theta 1000 → 989 → 973 → 958 → 944 → 930 (level 2). Falls steadily but
  not catastrophically — the game gets easier instead of punishing.
- Mixed player: theta ends near where it started (1064), as it should.
- Decline flag: 5 sessions at 1100 followed by 3 at 1000 → "watch";
  steady 1000s → "steady".

### Bugs the tests caught and fixed during this build

1. Difficulty ratings were off-centre (level 3 = 1100), so expected
   performance at theta 1000 was 0.36 instead of 0.50 and weak players
   barely fell. Fixed: level 3 = 1000, range 800–1200.
2. The jsdom playthrough initially used `innerText` (undefined in jsdom)
   and a CSS selector that missed the reminder text input (no `type`
   attribute). Both were test bugs, not app bugs; fixed in the test.

## Limitations / what is NOT done yet

- **No real-browser playthrough in this environment.** The sandbox
  Chromium (`/opt/meta-chromium/chrome`) refuses to start here
  ("Hatch WebGL domain policy is required for browser startup"), so the
  playthrough ran in jsdom instead. A CDP script for a real browser is
  included at `scripts/e2e-cdp.mjs` — Aditya should run it on his own
  machine (`npm run preview`, launch Chrome with remote debugging, then
  `node scripts/e2e-cdp.mjs`). Visual layout (fonts, colours, tap targets
  on a real tablet) has therefore not been eyeballed yet.
- **Voice is the browser Web Speech API, not Bhashini.** Assamese
  speechSynthesis voices may not exist on the test device; the app falls
  back to text. Bhashini TTS/STT is a Phase-2 replacement.
- **SpeechRecognition commands are English-only** in this MVP.
- **No caregiver dashboard, no backend API, no sync.** Sessions are
  queued locally (`synced: false`); nothing leaves the device yet.
- **No field testing** with elderly users — usability claims are
  design choices (large targets, no timers), not measured results.
- **Family photos** are stored as data URLs in localStorage (500 KB
  guard); many/large photos can fill the ~5 MB quota — IndexedDB
  migration is a Phase-2 item.
- **No automated accessibility audit** (contrast, screen-reader) yet.
- The service worker is a simple cache-first worker; it was verified as
  served (HTTP 200) but its offline behaviour after a real offline reload
  was not exercised in a real browser.

## Files

- `README.md` — user-facing overview + run instructions
- `src/lib/adaptive.ts` — adaptive engine (the ML story, fully commented)
- `src/lib/gameLogic.ts`, `src/lib/i18n.ts`, `src/lib/storage.ts`,
  `src/lib/types.ts`, `src/lib/voice.ts`
- `src/components/` — Home, ProgressView, RemindersView, GameShell,
  MemoryMatch, SequenceRecall, RoutineRecall, PatternRecognition, FamilyRecall
- `scripts/e2e-cdp.mjs` — real-browser CDP playthrough for Aditya's machine
