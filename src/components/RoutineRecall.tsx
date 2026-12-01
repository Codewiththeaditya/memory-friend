import { useRef, useState } from 'react';
import type { Lang } from '../lib/types';
import { isCorrectOrder, routineStepsForLevel, shuffle } from '../lib/gameLogic';
import { t } from '../lib/i18n';
import { GameShell, FinishCard } from './GameShell';
import type { GameStats } from './MemoryMatch';

/** Daily Routine Recall — MoCA: Orientation / executive function.
 *  Tap the steps of the day in the right order. No timer. */
export function RoutineRecall(props: {
  lang: Lang;
  level: number;
  onComplete: (s: GameStats) => void;
  onExit: () => void;
}) {
  const { lang, level, onComplete, onExit } = props;
  const steps = useRef(routineStepsForLevel(level)).current;
  const [shuffled, setShuffled] = useState(() => shuffle([...steps]));
  const [chosen, setChosen] = useState<string[]>([]);
  const [checks, setChecks] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);
  const [finalCorrect, setFinalCorrect] = useState(0);
  const startRef = useRef(Date.now());

  function pick(id: string) {
    if (finished || chosen.includes(id)) return;
    setChosen([...chosen, id]);
  }

  function undo() {
    setChosen(chosen.slice(0, -1));
  }

  function check() {
    if (chosen.length !== steps.length) return;
    const n = checks + 1;
    setChecks(n);
    const correctCount = chosen.filter((id, i) => id === steps[i].id).length;
    setFinalCorrect(correctCount);
    if (isCorrectOrder(chosen, steps) || n >= 3) {
      setFinished(true);
      onComplete({
        accuracy: correctCount / steps.length,
        attempts: n,
        correct: correctCount,
        meanResponseMs: (Date.now() - startRef.current) / steps.length,
      });
    } else {
      setFeedback(t(lang, 'tryAgain'));
      setChosen([]);
    }
  }

  function restart() {
    setShuffled(shuffle([...steps]));
    setChosen([]);
    setChecks(0);
    setFeedback('');
    setFinished(false);
    startRef.current = Date.now();
  }

  if (finished) {
    return (
      <GameShell lang={lang} title="Daily Routine Recall" domain="routine" level={level} onExit={onExit}>
        <FinishCard
          lang={lang}
          message={t(lang, 'wellDone')}
          detail={`${finalCorrect} / ${steps.length} ${t(lang, 'correct')} • ${checks} ${t(lang, 'attempts')}`}
          onPlayAgain={restart}
          onHome={onExit}
        />
      </GameShell>
    );
  }

  return (
    <GameShell lang={lang} title="Daily Routine Recall" domain="routine" level={level} onExit={onExit}>
      <p className="game-hint">{t(lang, 'tapInOrder')}</p>
      {feedback && <p className="game-hint">{feedback}</p>}
      <ol className="routine-chosen">
        {chosen.map((id) => {
          const s = steps.find((x) => x.id === id)!;
          return (
            <li key={id}>
              <span aria-hidden="true">{s.emoji}</span> {s.label}
            </li>
          );
        })}
        {chosen.length === 0 && <li className="muted">—</li>}
      </ol>
      <div className="routine-options">
        {shuffled
          .filter((s) => !chosen.includes(s.id))
          .map((s) => (
            <button key={s.id} className="btn btn-big" onClick={() => pick(s.id)}>
              <span aria-hidden="true">{s.emoji}</span> {s.label}
            </button>
          ))}
      </div>
      <div className="row">
        <button className="btn btn-secondary" onClick={undo} disabled={chosen.length === 0}>
          ↩ {t(lang, 'back')}
        </button>
        <button
          className="btn btn-primary"
          onClick={check}
          disabled={chosen.length !== steps.length}
        >
          {t(lang, 'done')} ✓
        </button>
      </div>
    </GameShell>
  );
}
