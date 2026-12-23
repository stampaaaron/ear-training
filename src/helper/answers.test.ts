import { describe, expect, it } from 'vitest';
import {
  canCheck,
  checkAnswers,
  fillGap,
  GapQuiz,
  isAllCorrect,
  isComplete,
  revealGap,
} from './answers';

const quiz: GapQuiz = {
  chords: ['Ij7', 'IIm7', 'V7', 'I6'],
  gaps: [1, 2],
  answers: {},
  verdicts: {},
  activeGap: 1,
};

describe('gap quiz', () => {
  it('judges nothing before the answers are checked', () => {
    const filled = fillGap(fillGap(quiz, 'IVj7'), 'V7');

    expect(filled.answers).toEqual({ 1: 'IVj7', 2: 'V7' });
    expect(filled.verdicts).toEqual({});
    expect(canCheck(filled)).toBe(true);
  });

  it('cannot be checked while a gap is empty', () => {
    const half = fillGap(quiz, 'IIm7');

    expect(canCheck(half)).toBe(false);
    expect(checkAnswers(half)).toBe(half);
  });

  it('locks correct answers and lets wrong ones be changed', () => {
    const checked = checkAnswers(fillGap(fillGap(quiz, 'IVj7'), 'V7'));
    expect(checked.verdicts).toEqual({ 1: 'wrong', 2: 'correct' });
    expect(checked.activeGap).toBe(1);
    expect(canCheck(checked)).toBe(false);

    expect(fillGap({ ...checked, activeGap: 2 }, 'IIm7').answers[2]).toBe('V7');

    const retried = checkAnswers(fillGap(checked, 'IIm7'));
    expect(isAllCorrect(retried)).toBe(true);
  });

  it('reveals a single gap and leaves the rest to solve', () => {
    const revealed = revealGap(quiz);
    expect(revealed.answers).toEqual({ 1: 'IIm7' });
    expect(revealed.verdicts).toEqual({ 1: 'revealed' });
    expect(revealed.activeGap).toBe(2);

    const checked = checkAnswers(fillGap(revealed, 'V7'));
    expect(checked.verdicts).toEqual({ 1: 'revealed', 2: 'correct' });
    expect(isComplete(checked)).toBe(true);
    expect(isAllCorrect(checked)).toBe(false);
  });

  it('remembers that a revealed answer had been right', () => {
    const filled = { ...fillGap(quiz, 'IIm7'), activeGap: 1 };
    const revealed = revealGap(filled);
    expect(revealed.verdicts[1]).toBe('confirmed');
    expect(fillGap({ ...revealed, activeGap: 1 }, 'V7').answers[1]).toBe(
      'IIm7'
    );

    const checked = checkAnswers(fillGap(revealed, 'V7'));
    expect(checked.verdicts).toEqual({ 1: 'confirmed', 2: 'correct' });
    expect(isComplete(checked)).toBe(true);
    expect(isAllCorrect(checked)).toBe(false);
  });

  it('completes without counting revealed answers as correct', () => {
    const solved = revealGap(revealGap(quiz));

    expect(solved.answers).toEqual({ 1: 'IIm7', 2: 'V7' });
    expect(isComplete(solved)).toBe(true);
    expect(isAllCorrect(solved)).toBe(false);
  });
});
