import { ChordFunction } from '../model/cadence';

export type Verdict = 'correct' | 'wrong' | 'revealed';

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
  quiz.verdicts[gap] === 'correct' || quiz.verdicts[gap] === 'revealed';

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

  return {
    ...quiz,
    answers,
    verdicts: { ...quiz.verdicts, [activeGap]: 'revealed' },
    activeGap: nextEmptyGap(quiz, answers),
  };
};

export const checkAnswers = (quiz: GapQuiz): GapQuiz => {
  if (!canCheck(quiz)) return quiz;

  const verdicts = { ...quiz.verdicts };
  for (const gap of quiz.gaps) {
    if (verdicts[gap] === 'revealed') continue;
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

export const showSolution = (quiz: GapQuiz): GapQuiz => {
  const answers = { ...quiz.answers };
  const verdicts = { ...quiz.verdicts };
  for (const gap of quiz.gaps) {
    if (verdicts[gap] === 'correct') continue;
    answers[gap] = quiz.chords[gap];
    verdicts[gap] = 'revealed';
  }

  return { ...quiz, answers, verdicts };
};
