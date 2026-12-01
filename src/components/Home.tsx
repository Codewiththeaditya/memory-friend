import { useState } from 'react';
import type { AppState, Domain, Lang } from '../lib/types';
import { LANGS, t, GAME_TITLES, GAME_DESCRIPTIONS } from '../lib/i18n';
import { DOMAIN_LABELS, levelForTheta, levelLabel, trendFlag } from '../lib/adaptive';
import { dueReminders, todayKey } from '../lib/storage';
import { speak, voiceSupported } from '../lib/voice';
import type { Screen } from '../App';

const GAMES: { id: Screen; gameKey: string; domain: Domain; emoji: string }[] = [
  { id: 'memory', gameKey: 'memory', domain: 'memory', emoji: '🃏' },
  { id: 'sequence', gameKey: 'sequence', domain: 'attention', emoji: '🎵' },
  { id: 'routine', gameKey: 'routine', domain: 'routine', emoji: '🌅' },
  { id: 'pattern', gameKey: 'pattern', domain: 'pattern', emoji: '🔍' },
  { id: 'family', gameKey: 'family', domain: 'memory', emoji: '👨‍👩‍👧' },
  { id: 'story', gameKey: 'story', domain: 'language', emoji: '📖' },
  { id: 'orientation', gameKey: 'orientation', domain: 'orientation', emoji: '🧭' },
];

export function Home(props: {
  state: AppState;
  onNavigate: (s: Screen) => void;
  onLang: (l: Lang) => void;
  onName: (name: string) => void;
  onSettings: (s: AppState['settings']) => void;
}) {
  const { state, onNavigate, onLang, onName, onSettings } = props;
  const lang = state.lang;
  const [nameInput, setNameInput] = useState(state.patientName);
  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? t(lang, 'goodMorning') : hour < 17 ? t(lang, 'goodAfternoon') : t(lang, 'goodEvening');
  const due = dueReminders(state, now);
  const todayDone = state.reminders.filter((r) => r.doneToday === todayKey(now)).length;

  return (
    <div className="home">
      <header className="home-header">
        <div>
          <h1>{t(lang, 'appTitle')}</h1>
          <p className="subtitle">{t(lang, 'appSubtitle')}</p>
        </div>
        <div className="lang-switch" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button
              key={l.code}
              className={`btn lang-btn ${lang === l.code ? 'active' : ''}`}
              onClick={() => onLang(l.code)}
              aria-pressed={lang === l.code}
            >
              {l.label}
            </button>
          ))}
        </div>
      </header>

      <section className="card greeting-card">
        <div className="date-time">
          <span className="clock">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <span className="date">
            {now.toLocaleDateString(lang === 'en' ? 'en-IN' : lang === 'hi' ? 'hi-IN' : 'as-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </span>
        </div>
        <h2>
          {greeting}
          {state.patientName ? `, ${state.patientName}` : ''} 👋
        </h2>
        {!state.patientName && (
          <div className="name-row">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={t(lang, 'nameLabel')}
              aria-label={t(lang, 'nameLabel')}
            />
            <button className="btn btn-primary" onClick={() => onName(nameInput.trim())}>
              {t(lang, 'saveName')}
            </button>
          </div>
        )}
        {voiceSupported() && (
          <button
            className="btn btn-secondary"
            onClick={() => speak(`${greeting}. ${t(lang, 'appTitle')}.`, lang)}
          >
            🔊 {t(lang, 'tapToHear')}
          </button>
        )}
      </section>

      {due.length > 0 && (
        <section className="card due-card" role="alert">
          <h2>⏰ {t(lang, 'dueNow')}</h2>
          {due.map((r) => (
            <p key={r.id}>
              <strong>{r.time}</strong> — {r.text}
            </p>
          ))}
          <button
            className="btn btn-primary"
            onClick={() => {
              speak(due.map((r) => r.text).join('. '), lang);
              onNavigate('reminders');
            }}
          >
            🔊 {t(lang, 'speakReminder')}
          </button>
        </section>
      )}

      <section className="card">
        <h2>
          📋 {t(lang, 'remindersToday')}: {todayDone} / {state.reminders.length} {t(lang, 'done')}
        </h2>
        <button className="btn btn-primary" onClick={() => onNavigate('reminders')}>
          {t(lang, 'reminders')} →
        </button>
      </section>

      <h2 className="section-title">🎮 {t(lang, 'games')}</h2>
      <div className="game-cards">
        {GAMES.map((g) => {
          const skill = state.skills[g.domain];
          const level = levelForTheta(skill.theta);
          return (
            <button key={g.id} className="game-card" onClick={() => onNavigate(g.id)}>
              <span className="game-emoji" aria-hidden="true">{g.emoji}</span>
              <span className="game-name">{GAME_TITLES[g.gameKey][lang]}</span>
              <span className="game-desc">{GAME_DESCRIPTIONS[g.gameKey][lang]}</span>
              <span className="game-meta">
                {DOMAIN_LABELS[g.domain][lang]} • {t(lang, 'level')} {level} — {levelLabel(level, lang)}
              </span>
            </button>
          );
        })}
      </div>

      <button className="btn btn-primary btn-wide" onClick={() => onNavigate('progress')}>
        📈 {t(lang, 'myProgress')}
      </button>

      <section className="card settings-card" aria-label={t(lang, 'settings')}>
        <h2>⚙️ {t(lang, 'settings')}</h2>
        <p className="game-hint">{t(lang, 'textSize')}</p>
        <div className="row" role="group" aria-label={t(lang, 'textSize')}>
          {(['small', 'medium', 'large'] as const).map((size) => (
            <button
              key={size}
              className={`btn ${state.settings.textSize === size ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onSettings({ ...state.settings, textSize: size })}
              aria-pressed={state.settings.textSize === size}
            >
              {t(lang, size === 'small' ? 'textSmall' : size === 'medium' ? 'textMedium' : 'textLarge')}
            </button>
          ))}
        </div>
        <div className="row">
          <button
            className={`btn ${state.settings.highContrast ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onSettings({ ...state.settings, highContrast: !state.settings.highContrast })}
            aria-pressed={state.settings.highContrast}
          >
            {state.settings.highContrast ? '✓ ' : ''}◐ {t(lang, 'highContrast')}
          </button>
        </div>
      </section>

      <p className="disclaimer">{t(lang, 'disclaimer')}</p>
      {trendFlag(state.skills.memory.history) === 'watch' && (
        <p className="watch-note">
          A caregiver note: memory practice has been lower than usual for a few sessions. Keep
          playing gently — and a family member may want to check in.
        </p>
      )}
    </div>
  );
}
