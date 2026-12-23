import { create } from 'zustand';
import { checkAnswers, fillGap, GapQuiz, revealGap } from '../helper/answers';
import {
  generateFocusedCadence,
  getFocusFunctions,
  getFocusPositions,
} from '../helper/cadence';
import { pickGaps } from '../helper/gaps';
import { ChordFunction } from '../model/cadence';
import { QuizOption } from '../model/quiz';
import { CadenceVoicing, voiceCadence } from '../model/voiceLeading';
import { getRandomMidiNote } from '../player';
import { useQuizStore } from './quiz';
import { defaultSettings, Settings } from './settings';

type Cadence = GapQuiz & {
  setKey: string;
  voicings: CadenceVoicing[];
};

export const useCadenceStore = create<{ current?: Cadence }>()(() => ({}));

export const toFunctions = (options: QuizOption[] = []) =>
  options.map(({ name }) => name as ChordFunction);

const update = (change: (current: Cadence) => GapQuiz) =>
  useCadenceStore.setState(({ current }) =>
    current ? { current: { ...current, ...change(current) } } : {}
  );

export const selectGap = (activeGap: number) =>
  update((current) => ({ ...current, activeGap }));

export const answerGap = (answer: ChordFunction) =>
  update((current) => fillGap(current, answer));

export const check = () => update(checkAnswers);

export const revealActiveGap = () => update(revealGap);

export function useNextCadence() {
  return (
    setKey: string,
    functions: ChordFunction[],
    settings: Settings
  ): Cadence | undefined => {
    const length = settings.cadenceBars ?? defaultSettings.cadenceBars;
    const focus = getFocusFunctions(functions, length);
    const chords = generateFocusedCadence(functions, length, focus);

    let current: Cadence | undefined;

    if (chords) {
      const gaps = pickGaps(
        chords.length,
        settings.cadencePrefill ?? defaultSettings.cadencePrefill,
        Math.random,
        // Ask for at least one of the chords the set is about.
        getFocusPositions(chords, focus)
      );

      current = {
        setKey,
        chords,
        voicings: voiceCadence(
          chords,
          getRandomMidiNote(settings.startNoteRange)
        ),
        gaps,
        answers: {},
        verdicts: {},
        activeGap: gaps[0],
      };
    }

    useCadenceStore.setState({ current }, true);
    // The option buttons are shared with the other quizzes and stay inactive
    // while an answer is revealed there.
    useQuizStore.setState({}, true);

    return current;
  };
}
