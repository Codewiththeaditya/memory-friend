// ---------------------------------------------------------------------------
// Memory Friend — patient app, SIH26003 major project (patient-app MVP).
// ---------------------------------------------------------------------------
// Screens: home / progress / reminders / 5 games. All state lives in
// localStorage (see lib/storage.ts) so the app works fully offline.
// Every completed game session is recorded through the adaptive engine
// (lib/adaptive.ts) and stored as a SessionRecord with synced:false —
// the Phase-2 backend/caregiver dashboard will upload those records.
// NON-CLINICAL: scores are engagement/performance scores only; the app
// never diagnoses, treats, or claims to slow dementia.
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useState } from 'react';
import type { AppState, Domain, FamilyPerson, Lang, Reminder } from './lib/types';
import { loadState, saveState } from './lib/storage';
import { difficultyForLevel, levelForTheta, updateSkill } from './lib/adaptive';
import { t } from './lib/i18n';
import { listenOnce, recognitionSupported, speak, voiceSupported } from './lib/voice';
import { Home } from './components/Home';
import { ProgressView } from './components/ProgressView';
import { RemindersView } from './components/RemindersView';
import { MemoryMatch, type GameStats } from './components/MemoryMatch';
import { SequenceRecall } from './components/SequenceRecall';
import { RoutineRecall } from './components/RoutineRecall';
import { PatternRecognition } from './components/PatternRecognition';
import { FamilyRecall } from './components/FamilyRecall';

import { StoryRecall } from './components/StoryRecall';
import { OrientationRecall } from './components/OrientationRecall';

export type Screen =
  | 'home'
  | 'progress'
  | 'reminders'
  | 'memory'
  | 'sequence'
  | 'routine'
  | 'pattern'
  | 'family'
  | 'story'
  | 'orientation';

const GAME_DOMAIN: Record<string, Domain> = {
  memory: 'memory',
  family: 'memory',
  sequence: 'attention',
  routine: 'routine',
  pattern: 'pattern',
  story: 'language',
  orientation: 'orientation',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [screen, setScreen] = useState<Screen>('home');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  useEffect(() => saveState(state), [state]);

  // Voice: speak due reminders once when the app opens.
  useEffect(() => {
    if (!voiceSupported()) return;
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    const due = state.reminders.filter((r) => {
      const [h, m] = r.time.split(':').map(Number);
      return h * 60 + m <= mins && mins - (h * 60 + m) <= 30 && r.doneToday !== now.toISOString().slice(0, 10);
    });
    if (due.length > 0) {
      const timer = window.setTimeout(
        () => speak(`Reminder. ${due.map((r) => r.text).join('. ')}`, state.lang),
        1500,
      );
      return () => window.clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goHome = useCallback(() => setScreen('home'), []);

  /** Record a finished game session: adaptive update + sync-ready record. */
  function recordSession(game: string, stats: GameStats) {
    setState((prev) => {
      const domain = GAME_DOMAIN[game];
      const skill = prev.skills[domain];
      const levelBefore = levelForTheta(skill.theta);
      const difficulty = difficultyForLevel(levelBefore);
      const result = updateSkill(skill, { ...stats, difficulty });
      const now = new Date().toISOString();
      const record = {
        id: `s-${Date.now()}`,
        patientId: prev.patientId,
        game,
        domain,
        accuracy: stats.accuracy,
        attempts: stats.attempts,
        correct: stats.correct,
        meanResponseMs: stats.meanResponseMs,
        difficulty,
        thetaBefore: skill.theta,
        thetaAfter: result.theta,
        levelBefore,
        levelAfter: result.level,
        createdAt: now,
        synced: false,
      };
      return {
        ...prev,
        skills: {
          ...prev.skills,
          [domain]: {
            theta: result.theta,
            history: [
              ...skill.history,
              { theta: result.theta, accuracy: stats.accuracy, createdAt: now },
            ].slice(-20),
          },
        },
        sessions: [...prev.sessions, record],
      };
    });
  }

  function startListening() {
    if (!recognitionSupported()) {
      setVoiceNote(t(state.lang, 'voiceNotAvailable'));
      return;
    }
    setListening(true);
    setVoiceNote(t(state.lang, 'listening'));
    listenOnce(
      (cmd) => {
        setListening(false);
        if (cmd) {
          setVoiceNote('');
          setScreen(cmd === 'progress' ? 'progress' : cmd === 'reminders' ? 'reminders' : cmd);
        } else {
          setVoiceNote(t(state.lang, 'tryAgain'));
        }
      },
      () => {
        setListening(false);
        setVoiceNote(t(state.lang, 'voiceNotAvailable'));
      },
    );
  }

  const lang = state.lang;
  const gameLevel = (game: string) => levelForTheta(state.skills[GAME_DOMAIN[game]].theta);
  // v1.1 — text size + high contrast are applied on the app root so
  // every screen changes, and persisted via saveState(state) above.
  const rootClass = `app text-${state.settings.textSize}${state.settings.highContrast ? ' high-contrast' : ''}`;

  return (
    <div className={rootClass}>
      <div className="voice-bar">
        {recognitionSupported() ? (
          <button className="btn btn-secondary" onClick={startListening} disabled={listening}>
            🎤 {listening ? t(lang, 'listening') : t(lang, 'listen')}
          </button>
        ) : (
          <span className="muted">{t(lang, 'voiceNotAvailable')}</span>
        )}
        {voiceNote && <span className="voice-note">{voiceNote}</span>}
        <span className="offline-badge" title="Works offline — data is saved on this device">
          📶 {navigator.onLine ? 'Online' : 'Offline'} • saved on this device
        </span>
      </div>

      {screen === 'home' && (
        <Home
          state={state}
          onNavigate={setScreen}
          onLang={(l: Lang) => setState((s) => ({ ...s, lang: l }))}
          onName={(name) => setState((s) => ({ ...s, patientName: name }))}
          onSettings={(settings) => setState((s) => ({ ...s, settings }))}
        />
      )}
      {screen === 'progress' && <ProgressView state={state} lang={lang} onExit={goHome} />}
      {screen === 'reminders' && (
        <RemindersView
          state={state}
          lang={lang}
          onExit={goHome}
          onUpdate={(reminders: Reminder[]) => setState((s) => ({ ...s, reminders }))}
        />
      )}
      {screen === 'memory' && (
        <MemoryMatch lang={lang} level={gameLevel('memory')} onComplete={(s) => recordSession('memory', s)} onExit={goHome} />
      )}
      {screen === 'sequence' && (
        <SequenceRecall lang={lang} level={gameLevel('sequence')} onComplete={(s) => recordSession('sequence', s)} onExit={goHome} />
      )}
      {screen === 'routine' && (
        <RoutineRecall lang={lang} level={gameLevel('routine')} onComplete={(s) => recordSession('routine', s)} onExit={goHome} />
      )}
      {screen === 'pattern' && (
        <PatternRecognition lang={lang} level={gameLevel('pattern')} onComplete={(s) => recordSession('pattern', s)} onExit={goHome} />
      )}
      {screen === 'family' && (
        <FamilyRecall
          lang={lang}
          level={gameLevel('family')}
          family={state.family}
          onAddPerson={(p: FamilyPerson) => setState((s) => ({ ...s, family: [...s.family, p] }))}
          onComplete={(s) => recordSession('family', s)}
          onExit={goHome}
        />
      )}
      {screen === 'story' && (
        <StoryRecall lang={lang} level={gameLevel('story')} onComplete={(s) => recordSession('story', s)} onExit={goHome} />
      )}
      {screen === 'orientation' && (
        <OrientationRecall lang={lang} level={gameLevel('orientation')} onComplete={(s) => recordSession('orientation', s)} onExit={goHome} />
      )}
    </div>
  );
}
