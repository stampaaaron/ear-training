import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { alternativeVoicings } from '../model/voicing';
import { PlaybackMode } from '../player';

export const defaultSettings = {
  startNoteRange: [48, 72] as [number, number], // C3 - C5
  noteToNoteDelay: 1,
  releaseDelay: 2,
  playBackModes: ['harmonic', 'ascending'] as PlaybackMode[],
  delayBetweenModes: 0.5,
  autoPlayNext: true,
  // Cadence quiz: show chords as degrees (IIm7) or as symbols (Dm7).
  chordSymbols: false,
  cadenceBars: 8,
  cadenceTempo: 100, // BPM, one chord per bar of 4 beats
  cadenceBassVolume: 0.6,
  cadencePrefill: 0.5, // share of the inner chords which is given
  alternativeVoicings: false,
  voicings: alternativeVoicings,
};

export type Settings = typeof defaultSettings;

export const useSettings = create<Settings>()(
  persist(() => ({ ...defaultSettings }), { name: 'settings' })
);
