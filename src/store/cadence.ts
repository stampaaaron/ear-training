import { create } from 'zustand';
import { generateCadence } from '../helper/cadence';
import { ChordFunction } from '../model/cadence';
import { QuizOption } from '../model/quiz';
import { CadenceVoicing, voiceCadence } from '../model/voiceLeading';
import { getRandomMidiNote } from '../player';
import { defaultSettings, Settings } from './settings';

type Cadence = {
  setKey: string;
  chords: ChordFunction[];
  voicings: CadenceVoicing[];
};

export const useCadenceStore = create<{ current?: Cadence }>()(() => ({}));

export const toFunctions = (options: QuizOption[] = []) =>
  options.map(({ name }) => name as ChordFunction);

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

    const current = chords
      ? {
          setKey,
          chords,
          voicings: voiceCadence(
            chords,
            getRandomMidiNote(settings.startNoteRange)
          ),
        }
      : undefined;

    useCadenceStore.setState({ current });

    return current;
  };
}
