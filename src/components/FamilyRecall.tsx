import { useRef, useState } from 'react';
import type { FamilyPerson, Lang } from '../lib/types';
import { shuffle } from '../lib/gameLogic';
import { MAX_PHOTO_BYTES } from '../lib/storage';
import { t } from '../lib/i18n';
import { GameShell, FinishCard } from './GameShell';
import type { GameStats } from './MemoryMatch';

const ROUNDS = 5;

/** Family Photo Recall — MoCA: Delayed recall (familiar faces/names).
 *  Built-in placeholder people work with no upload. A caregiver can
 *  add a real family member with a photo (file input, stored locally
 *  as a data URL, 500 KB guard) — photos never leave the device. */
export function FamilyRecall(props: {
  lang: Lang;
  level: number;
  family: FamilyPerson[];
  onAddPerson: (p: FamilyPerson) => void;
  onComplete: (s: GameStats) => void;
  onExit: () => void;
}) {
  const { lang, level, family, onAddPerson, onComplete, onExit } = props;
  const [roundIdx, setRoundIdx] = useState(0);
  const [picks, setPicks] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const startRef = useRef(Date.now());

  // One target per round, options = target + 3 other names, shuffled.
  const [targets] = useState(() => shuffle([...family]).slice(0, ROUNDS));
  const target = targets[Math.min(roundIdx, targets.length - 1)];
  const options = useRef<Map<number, FamilyPerson[]>>(new Map()).current;
  if (!options.has(roundIdx)) {
    const others = shuffle(family.filter((p) => p.id !== target.id)).slice(0, 3);
    options.set(roundIdx, shuffle([target, ...others]));
  }
  const roundOptions = options.get(roundIdx) ?? [target];

  function pick(p: FamilyPerson) {
    if (finished) return;
    const total = picks + 1;
    setPicks(total);
    if (p.id === target.id) {
      const c = correct + 1;
      setCorrect(c);
      setFeedback(t(lang, 'correct'));
      advance(c, total);
    } else {
      setFeedback(t(lang, 'wrong'));
    }
  }

  function advance(correctSoFar: number, picksSoFar: number) {
    window.setTimeout(() => {
      setFeedback('');
      if (roundIdx + 1 >= Math.min(ROUNDS, targets.length)) {
        setFinished(true);
        onComplete({
          accuracy: correctSoFar / Math.max(picksSoFar, 1),
          attempts: picksSoFar,
          correct: correctSoFar,
          meanResponseMs: (Date.now() - startRef.current) / Math.max(picksSoFar, 1),
        });
      } else {
        setRoundIdx((r) => r + 1);
      }
    }, 1100);
  }

  function onPhotoFile(file: File | undefined) {
    setPhotoError('');
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(t(lang, 'photoTooBig'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setNewPhoto(String(reader.result));
    reader.readAsDataURL(file);
  }

  function addPerson() {
    if (!newName.trim()) return;
    onAddPerson({
      id: `p-${Date.now()}`,
      name: newName.trim(),
      relation: newRelation.trim() || 'Family',
      emoji: '😊',
      photoDataUrl: newPhoto,
    });
    setNewName('');
    setNewRelation('');
    setNewPhoto(null);
    setShowForm(false);
  }

  function restart() {
    setRoundIdx(0);
    setPicks(0);
    setCorrect(0);
    setFeedback('');
    setFinished(false);
    startRef.current = Date.now();
  }

  if (finished) {
    return (
      <GameShell lang={lang} title={t(lang, 'familyTitle')} domain="memory" level={level} onExit={onExit}>
        <FinishCard
          lang={lang}
          message={t(lang, 'wellDone')}
          detail={`${correct} / ${Math.min(ROUNDS, targets.length)} ${t(lang, 'correct')} • ${picks} ${t(lang, 'attempts')}`}
          onPlayAgain={restart}
          onHome={onExit}
        />
      </GameShell>
    );
  }

  return (
    <GameShell lang={lang} title={t(lang, 'familyTitle')} domain="memory" level={level} onExit={onExit}>
      <p className="game-hint">
        {t(lang, 'round')} {roundIdx + 1} {t(lang, 'of')} {Math.min(ROUNDS, targets.length)} —{' '}
        {t(lang, 'chooseName')}
      </p>
      <div className="family-face">
        {target.photoDataUrl ? (
          <img src={target.photoDataUrl} alt="Family member" />
        ) : (
          <span aria-hidden="true">{target.emoji}</span>
        )}
      </div>
      <div className="family-options">
        {roundOptions.map((p) => (
          <button key={`${roundIdx}-${p.id}`} className="btn btn-big" onClick={() => pick(p)}>
            {p.name}
          </button>
        ))}
      </div>
      {feedback && <p className="game-hint">{feedback}</p>}
      <div className="row">
        <button className="btn btn-secondary" onClick={() => setShowForm(!showForm)}>
          + {t(lang, 'addPerson')}
        </button>
      </div>
      {showForm && (
        <div className="add-person">
          <label>
            {t(lang, 'personName')}
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Aita" />
          </label>
          <label>
            {t(lang, 'relation')}
            <input value={newRelation} onChange={(e) => setNewRelation(e.target.value)} placeholder="Grandmother" />
          </label>
          <label>
            {t(lang, 'uploadPhoto')}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => onPhotoFile(e.target.files?.[0])}
            />
          </label>
          {photoError && <p className="error">{photoError}</p>}
          {newPhoto && <img className="photo-preview" src={newPhoto} alt="Preview" />}
          <button className="btn btn-primary" onClick={addPerson} disabled={!newName.trim()}>
            {t(lang, 'addPerson')}
          </button>
        </div>
      )}
    </GameShell>
  );
}
