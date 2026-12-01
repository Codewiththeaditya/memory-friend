import { useRef, useState } from 'react';
import type { Lang } from '../lib/types';
import { buildPatternRounds } from '../lib/gameLogic';
import { t } from '../lib/i18n';
import { GameShell, FinishCard } from './GameShell';
import type { GameStats } from './MemoryMatch';

const ROUNDS = 5;

/** Pattern & Object Recognition — MoCA: Abstraction / visuospatial.
 *  Find the one item that does not belong. */
export function PatternRecognition(props: {
  lang: Lang;
  level: number;
  onComplete: (s: GameStats) => void;
  onExit: () => void;
}) {
  const { lang, level, onComplete, onExit } = props;
  const [rounds, setRounds] = useState(() => buildPatternRounds(ROUNDS));
  const [roundIdx, setRoundIdx] = useState(0);
  const [picks, setPicks] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);
  const startRef = useRef(Date.now());

  const round = rounds[roundIdx];

  function pick(i: number) {
    if (finished) return;
    setPicks((p) => p + 1);
    if (i === round.oddIndex) {
      const c = correct + 1;
      setCorrect(c);
      setFeedback(t(lang, 'correct'));
      advance(c, picks + 1);
    } else {
      setFeedback(`${t(lang, 'wrong')} — ${round.hint}`);
    }
  }

  function advance(correctSoFar: number, picksSoFar: number) {
    window.setTimeout(() => {
      setFeedback('');
      if (roundIdx + 1 >= ROUNDS) {
        setFinished(true);
        onComplete({
          accuracy: correctSoFar / Math.max(picksSoFar, 1),
          attempts: picksSoFar,
          correct: correctSoFar,
          meanResponseMs: (Date.now() - startRef.current) / ROUNDS,
        });
      } else {
        setRoundIdx((r) => r + 1);
      }
    }, 1100);
  }

  function restart() {
    setRounds(buildPatternRounds(ROUNDS));
    setRoundIdx(0);
    setPicks(0);
    setCorrect(0);
    setFeedback('');
    setFinished(false);
    startRef.current = Date.now();
  }

  if (finished) {
    return (
      <GameShell lang={lang} title="Pattern Recognition" domain="pattern" level={level} onExit={onExit}>
        <FinishCard
          lang={lang}
          message={t(lang, 'wellDone')}
          detail={`${correct} / ${ROUNDS} ${t(lang, 'correct')} • ${picks} ${t(lang, 'attempts')}`}
          onPlayAgain={restart}
          onHome={onExit}
        />
      </GameShell>
    );
  }

  return (
    <GameShell lang={lang} title="Pattern Recognition" domain="pattern" level={level} onExit={onExit}>
      <p className="game-hint">
        {t(lang, 'round')} {roundIdx + 1} {t(lang, 'of')} {ROUNDS} — {t(lang, 'findOdd')}
      </p>
      <div className="pattern-grid">
        {round.options.map((o, i) => (
          <button key={`${roundIdx}-${i}`} className="pattern-card" onClick={() => pick(i)}>
            <span aria-hidden="true">{o.emoji}</span>
            <span className="card-label">{o.label}</span>
          </button>
        ))}
      </div>
      {feedback && <p className="game-hint">{feedback}</p>}
    </GameShell>
  );
}
