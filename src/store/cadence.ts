import { create } from 'zustand';
import {
  checkAnswers,
  fillGap,
  GapQuiz,
  revealGap,
  showSolution,
} from '../helper/answers';
import { generateCadence } from '../helper/cadence';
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

export const reveal = () => update(showSolution);

export const revealActiveGap = () => update(revealGap);

export function useNextCadence() {
  return (
    setKey: string,
    functions: ChordFunction[],
    settings: Settings
  ): Cadence | undefined => {
    const chords = generateCadence(
      functions,
      settings.cadenceBars ?? defaultSettings.cadenceBars
    );

    let current: Cadence | undefined;

    if (chords) {
      const gaps = pickGaps(
        chords.length,
        settings.cadencePrefill ?? defaultSettings.cadencePrefill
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
