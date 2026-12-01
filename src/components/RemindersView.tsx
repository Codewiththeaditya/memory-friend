import { useState } from 'react';
import type { AppState, Lang, Reminder, ReminderCategory } from '../lib/types';
import { t } from '../lib/i18n';
import { dueReminders, todayKey } from '../lib/storage';
import { speak } from '../lib/voice';

const CATEGORIES: ReminderCategory[] = ['medicine', 'hydration', 'activity', 'appointment'];
const CATEGORY_EMOJI: Record<ReminderCategory, string> = {
  medicine: '💊',
  hydration: '💧',
  activity: '🚶',
  appointment: '📅',
};

export function RemindersView(props: {
  state: AppState;
  lang: Lang;
  onExit: () => void;
  onUpdate: (reminders: Reminder[]) => void;
}) {
  const { state, lang, onExit, onUpdate } = props;
  const [text, setText] = useState('');
  const [time, setTime] = useState('08:00');
  const [category, setCategory] = useState<ReminderCategory>('medicine');
  const today = todayKey();
  const due = dueReminders(state);

  function toggleDone(r: Reminder) {
    onUpdate(
      state.reminders.map((x) =>
        x.id === r.id ? { ...x, doneToday: x.doneToday === today ? null : today } : x,
      ),
    );
  }

  function remove(id: string) {
    onUpdate(state.reminders.filter((x) => x.id !== id));
  }

  function add() {
    if (!text.trim()) return;
    onUpdate([
      ...state.reminders,
      { id: `r-${Date.now()}`, text: text.trim(), time, category, doneToday: null },
    ]);
    setText('');
  }

  const sorted = [...state.reminders].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="reminders-view">
      <div className="game-topbar">
        <button className="btn btn-secondary" onClick={onExit}>
          ← {t(lang, 'home')}
        </button>
        <h2>📋 {t(lang, 'reminders')}</h2>
      </div>

      {due.length > 0 && (
        <section className="card due-card" role="alert">
          <h3>⏰ {t(lang, 'dueNow')}</h3>
          {due.map((r) => (
            <div key={r.id} className="reminder-row">
              <span>
                <strong>{r.time}</strong> — {r.text}
              </span>
              <button className="btn btn-primary" onClick={() => toggleDone(r)}>
                {t(lang, 'markDone')} ✓
              </button>
            </div>
          ))}
          <button className="btn btn-secondary" onClick={() => speak(due.map((r) => r.text).join('. '), lang)}>
            🔊 {t(lang, 'speakReminder')}
          </button>
        </section>
      )}

      {sorted.length === 0 && <p className="game-hint">{t(lang, 'noReminders')}</p>}
      <ul className="reminder-list">
        {sorted.map((r) => {
          const done = r.doneToday === today;
          return (
            <li key={r.id} className={`reminder-row ${done ? 'done' : ''}`}>
              <span aria-hidden="true">{CATEGORY_EMOJI[r.category]}</span>
              <span className="reminder-text">
                <strong>{r.time}</strong> — {r.text}
                <small> {t(lang, r.category)}</small>
              </span>
              <button className="btn btn-secondary" onClick={() => speak(r.text, lang)} aria-label={t(lang, 'speakReminder')}>
                🔊
              </button>
              <button className="btn btn-primary" onClick={() => toggleDone(r)}>
                {done ? '✓ ' + t(lang, 'done') : t(lang, 'markDone')}
              </button>
              <button className="btn btn-danger" onClick={() => remove(r.id)} aria-label={t(lang, 'delete')}>
                🗑️
              </button>
            </li>
          );
        })}
      </ul>

      <section className="card add-reminder">
        <h3>+ {t(lang, 'addReminder')}</h3>
        <label>
          {t(lang, 'reminderText')}
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Blood pressure tablet" />
        </label>
        <label>
          {t(lang, 'reminderTime')}
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <div className="category-row" role="group" aria-label={t(lang, 'category')}>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={`btn ${category === c ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
            >
              {CATEGORY_EMOJI[c]} {t(lang, c)}
            </button>
          ))}
        </div>
        <button className="btn btn-primary btn-wide" onClick={add} disabled={!text.trim()}>
          {t(lang, 'addReminder')}
        </button>
      </section>
    </div>
  );
}
