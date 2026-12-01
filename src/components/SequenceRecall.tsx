import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../lib/types';
import { buildSequence, SEQUENCE_COLOURS } from '../lib/gameLogic';
import { tone } from '../lib/voice';
import { t } from '../lib/i18n';
import { GameShell, FinishCard } from './GameShell';
import type { GameStats } from './MemoryMatch';

const ROUNDS = 3;

/** Sequence Recall — MoCA: Attention / working memory. Simon-style. */
export function SequenceRecall(props: {
  lang: Lang;
  level: number;
  onComplete: (s: GameStats) => void;
  onExit: () => void;
}) {
  const { lang, level, onComplete, onExit } = props;
  const [sequence, setSequence] = useState<number[]>(() => buildSequence(level));
  const [phase, setPhase] = useState<'watch' | 'input' | 'done'>('watch');
  const [lit, setLit] = useState<number | null>(null);
  const [round, setRound] = useState(1);
  const [inputIdx, setInputIdx] = useState(0);
  const [taps, setTaps] = useState(0);
  const [correctTaps, setCorrectTaps] = useState(0);
  const [finished, setFinished] = useState(false);
  const [message, setMessage] = useState('');
  const startRef = useRef(Date.now());
  const timersRef = useRef<number[]>([]);

  function playSequence(seq: number[]) {
    setPhase('watch');
    setMessage(t(lang, 'watch'));
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    seq.forEach((colour, i) => {
      const id = window.setTimeout(() => {
        setLit(colour);
        tone(SEQUENCE_COLOURS[colour].freq);
        window.setTimeout(() => setLit(null), 450);
      }, 700 + i * 800);
      timersRef.current.push(id);
    });
    const end = window.setTimeout(() => {
      setPhase('input');
      setMessage(t(lang, 'yourTurn'));
      setInputIdx(0);
    }, 700 + seq.length * 800 + 300);
    timersRef.current.push(end);
  }

  useEffect(() => {
    playSequence(sequence);
    return () => timersRef.current.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function tap(colour: number) {
    if (phase !== 'input' || finished) return;
    tone(SEQUENCE_COLOURS[colour].freq, 200);
    setLit(colour);
    window.setTimeout(() => setLit(null), 250);
    setTaps((v) => v + 1);
    const expected = sequence[inputIdx];
    if (colour === expected) {
      setCorrectTaps((v) => v + 1);
      const nextIdx = inputIdx + 1;
      if (nextIdx >= sequence.length) {
        // Round complete
        if (round >= ROUNDS) {
          const totalTaps = taps + 1;
          const totalCorrect = correctTaps + 1;
          setFinished(true);
          setPhase('done');
          onComplete({
            accuracy: totalCorrect / Math.max(totalTaps, 1),
            attempts: totalTaps,
            correct: totalCorrect,
            meanResponseMs: (Date.now() - startRef.current) / Math.max(totalTaps, 1),
          });
        } else {
          setRound((r) => r + 1);
          const next = buildSequence(level);
          setSequence(next);
          setTimeout(() => playSequence(next), 600);
        }
      } else {
        setInputIdx(nextIdx);
      }
    } else {
      setMessage(t(lang, 'tryAgain'));
      // Wrong tap: that round ends gently, move to the next round.
      if (round >= ROUNDS) {
        const totalTaps = taps + 1;
        setFinished(true);
        setPhase('done');
        onComplete({
          accuracy: correctTaps / Math.max(totalTaps, 1),
          attempts: totalTaps,
          correct: correctTaps,
          meanResponseMs: (Date.now() - startRef.current) / Math.max(totalTaps, 1),
        });
      } else {
        setRound((r) => r + 1);
        const next = buildSequence(level);
        setSequence(next);
        setTimeout(() => playSequence(next), 900);
      }
    }
  }

  function restart() {
    const next = buildSequence(level);
    setSequence(next);
    setRound(1);
    setTaps(0);
    setCorrectTaps(0);
    setFinished(false);
    startRef.current = Date.now();
    playSequence(next);
  }

  if (finished) {
    return (
      <GameShell lang={lang} title="Sequence Recall" domain="attention" level={level} onExit={onExit}>
        <FinishCard
          lang={lang}
          message={t(lang, 'wellDone')}
          detail={`${correctTaps} ${t(lang, 'correct')} • ${taps} ${t(lang, 'attempts')}`}
          onPlayAgain={restart}
          onHome={onExit}
        />
      </GameShell>
    );
  }

  return (
    <GameShell lang={lang} title="Sequence Recall" domain="attention" level={level} onExit={onExit}>
      <p className="game-hint">
        {t(lang, 'round')} {round} {t(lang, 'of')} {ROUNDS} — {message}
      </p>
      <div className="sequence-grid">
        {SEQUENCE_COLOURS.map((c) => (
          <button
            key={c.id}
            className={`sequence-btn ${lit === c.id ? 'lit' : ''}`}
            style={{ backgroundColor: c.css }}
            onClick={() => tap(c.id)}
            disabled={phase !== 'input'}
            aria-label={c.name}
          >
            <span aria-hidden="true">{c.emoji}</span>
          </button>
        ))}
      </div>
      <p className="game-hint">{phase === 'watch' ? t(lang, 'watch') : t(lang, 'yourTurn')}</p>
    </GameShell>
  );
}
