import { useMemo, useRef, useState } from 'react';
import type { Lang } from '../lib/types';
import { buildDeckFromItems, buildMemoryDeck } from '../lib/gameLogic';
import { ASSAM_PACK } from '../lib/contentPacks';
import { t } from '../lib/i18n';
import { GameShell, FinishCard } from './GameShell';

export interface GameStats {
  accuracy: number;
  attempts: number;
  correct: number;
  meanResponseMs: number;
}

/**
 * Memory Match — MoCA: Delayed recall. Find matching pairs.
 * v1.1: two tile sets — Everyday tiles (the original items) and
 * Heritage tiles (the Assam content pack: rhino, gamusa, tea…).
 * The heritage deck is built from the pack data, in the player's
 * language, so a new pack needs no code change here.
 */
export function MemoryMatch(props: {
  lang: Lang;
  level: number;
  onComplete: (s: GameStats) => void;
  onExit: () => void;
}) {
  const { lang, level, onComplete, onExit } = props;
  const [mode, setMode] = useState<'everyday' | 'heritage'>('everyday');
  const [deck, setDeck] = useState(() => buildMemoryDeck(level));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [finished, setFinished] = useState(false);
  const startRef = useRef<number>(Date.now());
  const lockRef = useRef(false);

  const pairs = deck.length / 2;

  function flip(uid: number, itemId: string) {
    if (lockRef.current || finished) return;
    if (flipped.includes(uid) || matched.has(itemId)) return;
    const next = [...flipped, uid];
    setFlipped(next);
    if (next.length === 2) {
      setAttempts((a) => a + 1);
      const [a, b] = next.map((u) => deck[u]);
      if (a.itemId === b.itemId) {
        const m = new Set(matched);
        m.add(a.itemId);
        setMatched(m);
        setFlipped([]);
        if (m.size === pairs) {
          const totalMs = Date.now() - startRef.current;
          setFinished(true);
          onComplete({
            accuracy: pairs / (attempts + 1),
            attempts: attempts + 1,
            correct: pairs,
            meanResponseMs: totalMs / pairs,
          });
        }
      } else {
        lockRef.current = true;
        window.setTimeout(() => {
          setFlipped([]);
          lockRef.current = false;
        }, 1200); // generous — no time pressure, just a pause to look
      }
    }
  }

  function buildFor(m: 'everyday' | 'heritage') {
    return m === 'heritage'
      ? buildDeckFromItems(
          ASSAM_PACK.items.map((it) => ({ id: it.id, emoji: it.emoji, label: it.name[lang] })),
          level,
        )
      : buildMemoryDeck(level);
  }

  function switchMode(m: 'everyday' | 'heritage') {
    setMode(m);
    setDeck(buildFor(m));
    setFlipped([]);
    setMatched(new Set());
    setAttempts(0);
    setFinished(false);
    startRef.current = Date.now();
  }

  function restart() {
    setDeck(buildFor(mode));
    setFlipped([]);
    setMatched(new Set());
    setAttempts(0);
    setFinished(false);
    startRef.current = Date.now();
  }

  const done = useMemo(() => matched.size, [matched]);

  if (finished) {
    return (
      <GameShell lang={lang} title="Memory Match" domain="memory" level={level} onExit={onExit}>
        <FinishCard
          lang={lang}
          message={t(lang, 'wellDone')}
          detail={`${done} ${t(lang, 'pairsFound')} • ${attempts} ${t(lang, 'attempts')}`}
          onPlayAgain={restart}
          onHome={onExit}
        />
      </GameShell>
    );
  }

  return (
    <GameShell lang={lang} title="Memory Match" domain="memory" level={level} onExit={onExit}>
      <div className="row tile-mode" role="group" aria-label="Tile set">
        <button
          className={`btn ${mode === 'everyday' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => switchMode('everyday')}
          aria-pressed={mode === 'everyday'}
        >
          {t(lang, 'everydayTiles')}
        </button>
        <button
          className={`btn ${mode === 'heritage' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => switchMode('heritage')}
          aria-pressed={mode === 'heritage'}
        >
          🦏 {t(lang, 'heritageTiles')}
        </button>
      </div>
      <p className="game-hint">
        {done} / {pairs} {t(lang, 'pairsFound')} • {attempts} {t(lang, 'attempts')}
      </p>
      <div className="memory-grid" role="grid" aria-label="Memory Match">
        {deck.map((card) => {
          const open = flipped.includes(card.uid) || matched.has(card.itemId);
          return (
            <button
              key={card.uid}
              className={`memory-card ${open ? 'open' : ''} ${matched.has(card.itemId) ? 'matched' : ''}`}
              onClick={() => flip(card.uid, card.itemId)}
              aria-label={open ? card.label : 'Hidden card'}
            >
              <span aria-hidden="true">{open ? card.emoji : '❓'}</span>
              <span className="card-label">{open ? card.label : ''}</span>
            </button>
          );
        })}
      </div>
    </GameShell>
  );
}
