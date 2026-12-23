import { allCadenceOptions, cadenceGroupNaming } from './cadence';
import { chordGroupNaming } from './chord';
import { allChords } from './chordSet';
import { allIntervals } from './interval';
import { allScales, scaleGroupNaming } from './scale';

export enum QuizMode {
  intervals = 'intervals',
  chords = 'chords',
  scales = 'scales',
  cadences = 'cadences',
}

export const quizModeNames: Record<QuizMode, string> = {
  [QuizMode.intervals]: 'Intervals',
  [QuizMode.chords]: 'Chords',
  [QuizMode.scales]: 'Scales',
  [QuizMode.cadences]: 'Cadences',
};

export const quizModeNamesSignular: Record<QuizMode, string> = {
  [QuizMode.intervals]: 'Interval',
  [QuizMode.chords]: 'Chord',
  [QuizMode.scales]: 'Scale',
  [QuizMode.cadences]: 'Chord function',
};

export const quizOptions = {
  [QuizMode.intervals]: allIntervals,
  [QuizMode.chords]: allChords,
  [QuizMode.scales]: allScales,
  [QuizMode.cadences]: allCadenceOptions,
} as const;

export type QuizOption<M extends QuizMode = keyof typeof quizOptions> =
  (typeof quizOptions)[M][number];

export const quizGroups: { [M in QuizMode]: Record<string, string> } = {
  [QuizMode.intervals]: {},
  [QuizMode.chords]: chordGroupNaming,
  [QuizMode.scales]: scaleGroupNaming,
  [QuizMode.cadences]: cadenceGroupNaming,
};
