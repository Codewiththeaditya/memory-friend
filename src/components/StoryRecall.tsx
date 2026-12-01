import { useRef, useState } from 'react';
import type { Lang } from '../lib/types';
import { storiesFor } from '../lib/stories';
import { GAME_TITLES, t } from '../lib/i18n';
import { speak } from '../lib/voice';
import { GameShell, FinishCard } from './GameShell';
import type { GameStats } from './MemoryMatch';

/**
 * Story Recall — MoCA: Language / Delayed recall.
 * Listen to (or read) a short original story, then answer 3 recall
 * questions. No timer; up to 3 tries per question, then move on.
 * Stories are original to this project (see lib/stories.ts).
 */
export function StoryRecall(props: {
  lang: Lang;
  level: number;
  onComplete: (s: GameStats) => void;
  onExit: () => void;
}) {
  const { lang, level, onComplete, onExit } = props;
  const [storyIdx, setStoryIdx] = useState(0);
  const story = storiesFor(lang)[storyIdx % storiesFor(lang).length];
  const [phase, setPhase] = useState<'read' | 'questions'>('read');
  const [qIdx, setQIdx] = useState(0);
  const [tries, setTries] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [answered, setAnswered] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finalCorrect, setFinalCorrect] = useState(0);
  const startRef = useRef(Date.now());

  const question = story.questions[qIdx];

  function pick(i: number) {
    if (finished || answered) return;
    setAttempts((a) => a + 1);
    if (i === question.answerIndex) {
      setCorrect((c) => c + 1);
      setFeedback(t(lang, 'correct'));
      setAnswered(true);
    } else {
      const n = tries + 1;
      setTries(n);
      if (n >= 3) {
        setFeedback(t(lang, 'tryAgain'));
        setAnswered(true);
      } else {
        setFeedback(t(lang, 'wrong'));
      }
    }
  }

  function next() {
    setFeedback('');
    setAnswered(false);
    setTries(0);
    if (qIdx + 1 >= story.questions.length) {
      const totalCorrect = correct;
      setFinalCorrect(totalCorrect);
      setFinished(true);
      onComplete({
        accuracy: totalCorrect / story.questions.length,
        attempts: attempts + 1,
        correct: totalCorrect,
        meanResponseMs: (Date.now() - startRef.current) / story.questions.length,
      });
    } else {
      setQIdx((q) => q + 1);
    }
  }

  function restart() {
    setStoryIdx((i) => (i + 1) % storiesFor(lang).length);
    setPhase('read');
    setQIdx(0);
    setTries(0);
    setCorrect(0);
    setAttempts(0);
    setFeedback('');
    setAnswered(false);
    setFinished(false);
    startRef.current = Date.now();
  }

  if (finished) {
    return (
      <GameShell lang={lang} title={GAME_TITLES.story[lang]} domain="language" level={level} onExit={onExit}>
        <FinishCard
          lang={lang}
          message={t(lang, 'wellDone')}
          detail={`${finalCorrect} / ${story.questions.length} ${t(lang, 'correct')} • ${attempts} ${t(lang, 'attempts')}`}
          onPlayAgain={restart}
          onHome={onExit}
        />
      </GameShell>
    );
  }

  return (
    <GameShell lang={lang} title={GAME_TITLES.story[lang]} domain="language" level={level} onExit={onExit}>
      {phase === 'read' ? (
        <div className="story-read">
          <h2>{story.title}</h2>
          {story.sentences.map((s, i) => (
            <p key={i} className="story-sentence">
              {s}
            </p>
          ))}
          <div className="row">
            <button className="btn btn-secondary" onClick={() => speak(story.sentences.join(' '), lang)}>
              🔊 {t(lang, 'listenToStory')}
            </button>
            <button className="btn btn-primary" onClick={() => setPhase('questions')}>
              {t(lang, 'startQuestions')} →
            </button>
          </div>
        </div>
      ) : (
        <div className="story-questions">
          <p className="game-hint">
            {t(lang, 'question')} {qIdx + 1} {t(lang, 'of')} {story.questions.length}
          </p>
          <h2>{question.question}</h2>
          <div className="family-options">
            {question.options.map((opt, i) => (
              <button key={i} className="btn btn-big" onClick={() => pick(i)} disabled={answered}>
                {opt}
              </button>
            ))}
          </div>
          {feedback && <p className="game-hint">{feedback}</p>}
          {answered && (
            <button className="btn btn-primary btn-wide" onClick={next}>
              {qIdx + 1 >= story.questions.length ? `${t(lang, 'finish')} ✓` : `${t(lang, 'next')} →`}
            </button>
          )}
        </div>
      )}
    </GameShell>
  );
}
