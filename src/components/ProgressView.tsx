import type { AppState, Domain, Lang } from '../lib/types';
import { DOMAIN_LABELS, levelForTheta, levelLabel, trendFlag } from '../lib/adaptive';
import { activeDays, hasEnoughDaysForTrend, MIN_ACTIVE_DAYS_FOR_TREND } from '../lib/storage';
import { t } from '../lib/i18n';
import { MOCA_MAP } from './GameShell';

/**
 * Progress view — encouraging words and stars only. No numbers that
 * look like a medical score, and no clinical language anywhere.
 * The trend flag ("watch") is shown in plain words for a caregiver.
 *
 * Data-sufficiency rule (v1.1, idea borrowed from Cogni-Care's
 * rule-based analysis engine — see novelty plan): no trend is shown
 * until the patient has played on at least 3 different days. Below
 * that, the view says so in plain words instead of guessing.
 */
const DOMAINS: Domain[] = ['memory', 'attention', 'routine', 'pattern', 'language', 'orientation'];

export function ProgressView(props: { state: AppState; lang: Lang; onExit: () => void }) {
  const { state, lang, onExit } = props;
  const totalSessions = state.sessions.length;
  const enoughDays = hasEnoughDaysForTrend(state);

  function stars(theta: number): number {
    return Math.max(1, Math.min(5, Math.round((theta - 600) / 200)));
  }

  return (
    <div className="progress-view">
      <div className="game-topbar">
        <button className="btn btn-secondary" onClick={onExit}>
          ← {t(lang, 'home')}
        </button>
        <h2>{t(lang, 'myProgress')}</h2>
      </div>
      <p className="game-hint">
        {totalSessions} {t(lang, 'sessionsPlayed')} — {t(lang, 'keepGoing')}
      </p>
      {!enoughDays && totalSessions > 0 && (
        <p className="game-hint not-enough-days" role="status">
          {t(lang, 'notEnoughDays')} ({activeDays(state)} / {MIN_ACTIVE_DAYS_FOR_TREND})
        </p>
      )}
      {totalSessions === 0 && <p className="game-hint">{t(lang, 'noSessionsYet')}</p>}
      <div className="progress-cards">
        {DOMAINS.map((d) => {
          const skill = state.skills[d];
          const level = levelForTheta(skill.theta);
          const flag = trendFlag(skill.history);
          const recent = skill.history.slice(-5);
          return (
            <section key={d} className="card">
              <h3>
                {DOMAIN_LABELS[d][lang]} <span className="muted">• {MOCA_MAP[d]}</span>
              </h3>
              <p>
                {t(lang, 'level')} {level} — {levelLabel(level, lang)}
              </p>
              <p className="stars" aria-label={`${stars(skill.theta)} ${t(lang, 'stars')}`}>
                {'★'.repeat(stars(skill.theta))}
                {'☆'.repeat(5 - stars(skill.theta))}
              </p>
              <p className="muted">
                {skill.history.length} {t(lang, 'sessionsPlayed')}
                {enoughDays && flag === 'watch' ? ' • Lower than usual lately — keep playing gently.' : ''}
                {enoughDays && flag === 'steady' ? ' • Steady — nice work.' : ''}
              </p>
              {enoughDays && recent.length > 0 && (
                <div className="trend-bar" aria-hidden="true">
                  {recent.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${Math.max(12, ((h.theta - 600) / 1000) * 100)}%` }}
                      title={`Session ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <h3>{t(lang, 'myProgress')} — recent games</h3>
      <ul className="session-list">
        {state.sessions.slice(-8).reverse().map((s) => (
          <li key={s.id}>
            {s.game} — {Math.round(s.accuracy * 100)}% correct •{' '}
            {new Date(s.createdAt).toLocaleDateString()} • level {s.levelAfter}
          </li>
        ))}
        {state.sessions.length === 0 && <li>{t(lang, 'noSessionsYet')}</li>}
      </ul>
    </div>
  );
}
