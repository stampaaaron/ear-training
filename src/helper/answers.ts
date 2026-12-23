import { ChordFunction } from '../model/cadence';

// `confirmed`: revealed, but the right answer had already been filled in.
export type Verdict = 'correct' | 'wrong' | 'revealed' | 'confirmed';

export type GapQuiz = {
  chords: ChordFunction[];
  // Positions to fill in, in playing order.
  gaps: number[];
  answers: Record<number, ChordFunction>;
  // Only set by checking or revealing; changing an answer removes its verdict.
  verdicts: Record<number, Verdict>;
  activeGap: number;
};

export const isLocked = (quiz: GapQuiz, gap: number) =>
  !!quiz.verdicts[gap] && quiz.verdicts[gap] !== 'wrong';

export const isComplete = (quiz: GapQuiz) =>
  quiz.gaps.every((gap) => isLocked(quiz, gap));

export const isAllCorrect = (quiz: GapQuiz) =>
  quiz.gaps.every((gap) => quiz.verdicts[gap] === 'correct');

// Everything is filled in and at least one answer has not been checked yet.
export const canCheck = (quiz: GapQuiz) =>
  quiz.gaps.every((gap) => quiz.answers[gap]) &&
  quiz.gaps.some((gap) => !quiz.verdicts[gap]);

// The next gap after the active one which is still empty, wrapping around.
const nextEmptyGap = (
  { gaps, activeGap }: GapQuiz,
  answers: GapQuiz['answers']
) => {
  const empty = gaps.filter((gap) => !answers[gap]);
  return empty.find((gap) => gap > activeGap) ?? empty[0] ?? activeGap;
};

/** Fills the active gap and moves on to the next empty one. */
export const fillGap = (quiz: GapQuiz, answer: ChordFunction): GapQuiz => {
  const { activeGap } = quiz;
  if (isLocked(quiz, activeGap)) return quiz;

  const answers = { ...quiz.answers, [activeGap]: answer };
  const verdicts = { ...quiz.verdicts };
  delete verdicts[activeGap];

  return {
    ...quiz,
    answers,
    verdicts,
    activeGap: nextEmptyGap(quiz, answers),
  };
};

/** Gives away the active gap only, so that the rest can still be solved. */
export const revealGap = (quiz: GapQuiz): GapQuiz => {
  const { activeGap } = quiz;
  if (isLocked(quiz, activeGap)) return quiz;

  const answers = { ...quiz.answers, [activeGap]: quiz.chords[activeGap] };
  const verdict: Verdict =
    quiz.answers[activeGap] === quiz.chords[activeGap]
      ? 'confirmed'
      : 'revealed';

  return {
    ...quiz,
    answers,
    verdicts: { ...quiz.verdicts, [activeGap]: verdict },
    activeGap: nextEmptyGap(quiz, answers),
  };
};

export const checkAnswers = (quiz: GapQuiz): GapQuiz => {
  if (!canCheck(quiz)) return quiz;

  const verdicts = { ...quiz.verdicts };
  for (const gap of quiz.gaps) {
    if (isLocked(quiz, gap)) continue;
    verdicts[gap] =
      quiz.answers[gap] === quiz.chords[gap] ? 'correct' : 'wrong';
  }

  return {
    ...quiz,
    verdicts,
    activeGap:
      quiz.gaps.find((gap) => verdicts[gap] === 'wrong') ?? quiz.activeGap,
  };
};
