# Memory Friend — Patient App (SIH26003)

AI-Based Cognitive Gaming and Memory Assistance Platform for Elderly
Dementia Patients in North Eastern Region (NER) — **patient-app MVP**.

Aditya Pratap Singh, KIET BTech ECE 2024–2028. Final-year major project.
Problem Statement: **SIH26003** (Ministry of Development of North Eastern
Region — MDoNER). Full analysis:
`~/workspace/major-project-evaluation/sih26003-cognitive-gaming.md`.
Proposal draft:
`~/workspace/goals/major-project-selection/files/sih26003-proposal-synopsis.md`.

> **Non-clinical boundary:** this app is for fun and daily practice only.
> It does not diagnose, treat, or claim to slow dementia. Scores shown
> are engagement / performance scores, never clinical scores.

## What it is

A tablet-first, offline-first Progressive Web App for the elderly patient:

- **Home** — large date/time, greeting, today's reminders, 7 big game cards.
  Language switcher: **English / Hindi / Assamese**.
- **7 games**, each labelled with its MoCA domain in the UI and in code:
  1. Memory Match — MoCA: Delayed recall
  2. Sequence Recall — MoCA: Attention (Simon-style, colour + sound)
  3. Daily Routine Recall — MoCA: Orientation (order the day's steps)
  4. Pattern Recognition — MoCA: Abstraction (odd one out)
  5. Family Photo Recall — MoCA: Delayed recall (match faces to names;
     built-in placeholder family + photo upload stored locally)
  6. Story Recall (v1.1) — MoCA: Language (listen to a short story,
     then answer 3 recall questions; stories in EN/HI/AS)
  7. Orientation (v1.1) — MoCA: Orientation (questions computed from
     the real date/time: day, time of day, month, season, festival)
- **Heritage Assam content pack (v1.1)** — 12 items (Kaziranga Rhino,
  Muga Silk, Gamusa, Hornbill, Assam Tea, Bihu Pepa, Japi Hat, Orchid
  and more) as data in `src/lib/contentPacks.ts`, not hard-coded
  strings. Memory Match has a Heritage-tiles mode using the pack, and
  Pattern Recognition includes heritage rounds. A new state pack is
  added by adding one object — no game code changes.
- **Settings (v1.1)** — text size Small / Medium / Large and a
  high-contrast toggle on Home, applied to the whole app and saved
  in localStorage.
- **Data sufficiency (v1.1)** — Progress shows no trend until the
  patient has played on 3 different days; below that it says so in
  plain words. (Idea borrowed from Cogni-Care's rule-based analysis;
  see the novelty plan.)
- **Adaptive engine** — per-domain Elo/IRT-style skill estimate
  (see `src/lib/adaptive.ts` for the formula). Difficulty moves from the
  accumulated skill, never from one round. Levels are shown in plain
  words ("Getting easier" / "Just right" / "More challenging").
- **Reminders** — medicines, hydration, daily activities, appointments.
  Add / tick done / delete, with voice + visual prompts. 6 demo
  reminders pre-seeded.
- **Voice** — browser Web Speech API (speak prompts, listen for simple
  commands: home, a game name, reminders). Graceful fallback when
  unavailable. Phase 2 replaces this with Bhashini TTS/STT.
- **Progress view** — stars and plain-words trend per domain, recent
  sessions. No clinical-looking numbers.
- **Offline-first** — PWA manifest + service worker, all data in
  localStorage. Every session is stored with `synced: false` so the
  Phase-2 backend can upload it later.

## Run it

```bash
npm install
npm run dev      # development server
npm run build    # typecheck + production build
npm run preview  # serve the production build (http://localhost:4173)
npm test         # 35 tests: adaptive engine + DOM playthrough of all games + v1.1 features
```

## Tech stack

Vite + React 19 + TypeScript. No backend yet, no paid services, no
external images (emoji tiles only, so it works offline).

## Project structure

```
src/
  App.tsx                  Screen router + session recording
  main.tsx                 Service-worker registration
  index.css                Elderly-first styling (22px base, ≥56px targets)
  lib/
    adaptive.ts            Elo/IRT adaptive engine + trend flag
    contentPacks.ts        Heritage content packs as data (Assam first)
    stories.ts             Original Story Recall stories (EN/HI/AS)
    orientation.ts         Real-date orientation questions
    gameLogic.ts           Pure game logic (deck, routine, pattern, sequence)
    i18n.ts                EN / HI / AS strings + game titles
    storage.ts             localStorage persistence + sync-ready model
    types.ts               Shared types (SessionRecord carries synced:false)
    voice.ts               Web Speech API wrapper
  components/
    Home.tsx  ProgressView.tsx  RemindersView.tsx  GameShell.tsx
    MemoryMatch.tsx  SequenceRecall.tsx  RoutineRecall.tsx
    PatternRecognition.tsx  FamilyRecall.tsx
    StoryRecall.tsx  OrientationRecall.tsx
public/
  manifest.webmanifest  sw.js  icon-*.svg
scripts/
  e2e-cdp.mjs              Real-browser playthrough (CDP) — run on your machine
docs/
  BUILD_REPORT.md          What was built, verified, and what is NOT done yet
```

## What is NOT done yet

Caregiver dashboard, backend API (Node/Express + MongoDB), real sync,
Bhashini voice, and field testing with elderly users. See
`docs/BUILD_REPORT.md` for the honest list.
