import type { ReactNode } from 'react';
import type { Domain, Lang } from '../lib/types';
import { DOMAIN_LABELS, levelLabel } from '../lib/adaptive';
import { t } from '../lib/i18n';

/**
 * Shared shell for every game screen. Elderly UX is enforced here so
 * no game can forget it: a big Back/Home button is always visible,
 * one action per screen, large text, and the MoCA domain + plain-words
 * level are shown at the top of every game.
 *
 * MoCA mapping (shown in the UI and in code):
 *  memory   -> Delayed recall / Visuospatial (Memory Match, Family Recall)
 *  attention-> Attention / Working memory (Sequence Recall)
 *  routine  -> Orientation / Executive function (Daily Routine Recall)
 *  pattern  -> Abstraction / Visuospatial (Pattern Recognition)
 */
export const MOCA_MAP: Record<Domain, string> = {
  memory: 'MoCA: Delayed recall',
  attention: 'MoCA: Attention',
  routine: 'MoCA: Orientation',
  pattern: 'MoCA: Abstraction',
  language: 'MoCA: Language',
  orientation: 'MoCA: Orientation',
};

export function GameShell(props: {
  lang: Lang;
  title: string;
  domain: Domain;
  level: number;
  onExit: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { lang, title, domain, level, onExit, children, footer } = props;
  return (
    <div className="game-shell">
      <div className="game-topbar">
        <button className="btn btn-secondary" onClick={onExit} aria-label={t(lang, 'back')}>
          ← {t(lang, 'home')}
        </button>
        <div className="game-meta">
          <strong>{title}</strong>
          <span>
            {DOMAIN_LABELS[domain][lang]} • {MOCA_MAP[domain]}
          </span>
          <span>
            {t(lang, 'level')} {level} — {levelLabel(level, lang)}
          </span>
        </div>
      </div>
      <div className="game-body">{children}</div>
      {footer ? <div className="game-footer">{footer}</div> : null}
    </div>
  );
}

export function FinishCard(props: {
  lang: Lang;
  message: string;
  detail: string;
  onPlayAgain: () => void;
  onHome: () => void;
}) {
  return (
    <div className="finish-card">
      <div className="finish-emoji" aria-hidden="true">🎉</div>
      <h2>{props.message}</h2>
      <p>{props.detail}</p>
      <div className="row">
        <button className="btn btn-primary" onClick={props.onPlayAgain}>
          {t(props.lang, 'playAgain')}
        </button>
        <button className="btn btn-secondary" onClick={props.onHome}>
          {t(props.lang, 'home')}
        </button>
      </div>
    </div>
  );
}
