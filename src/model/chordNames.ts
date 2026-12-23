import {
  ChordFunction,
  chordFunctionChords,
  chordFunctionRoots,
} from './cadence';
import { intervalDistanceMap } from './interval';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PITCHES = [0, 2, 4, 5, 7, 9, 11];

// The usual name of each major key, by pitch class.
const KEY_NAMES = [
  'C',
  'D♭',
  'D',
  'E♭',
  'E',
  'F',
  'F♯',
  'G',
  'A♭',
  'A',
  'B♭',
  'B',
];

const SHARP_NAMES = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
const FLAT_NAMES = 'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ');

const suffix = (chordFunction: ChordFunction) => {
  const { intervals } = chordFunctionChords[chordFunction];
  const has = (interval: string) => intervals.some((i) => i === interval);

  if (has('6')) return '6';
  if (has('7')) return 'maj7';
  if (has('b5')) return 'm7b5';
  return has('b3') ? 'm7' : '7';
};

// Spells the root by its degree: the fourth of F is B♭, never A♯. Double
// accidentals are replaced by the simpler name of the same note.
const getRootName = (chordFunction: ChordFunction, key: number) => {
  const root = chordFunctionRoots[chordFunction];
  const degree = Number(root.replace(/[b#]/g, ''));
  const pitch = (key + intervalDistanceMap[root]) % 12;

  const letter = (LETTERS.indexOf(KEY_NAMES[key][0]) + degree - 1) % 7;
  // -1 for a flat, 1 for a sharp
  const accidental = ((pitch - LETTER_PITCHES[letter] + 18) % 12) - 6;

  if (Math.abs(accidental) > 1) {
    return (accidental < 0 ? FLAT_NAMES : SHARP_NAMES)[pitch];
  }

  return LETTERS[letter] + (['♭', '', '♯'][accidental + 1] ?? '');
};

/**
 * The absolute chord symbol of a function, e.g. IIm7 in F is Gm7. `keyNote` is
 * any MIDI note of the tonic.
 */
export const getChordSymbol = (chordFunction: ChordFunction, keyNote: number) =>
  getRootName(chordFunction, keyNote % 12) + suffix(chordFunction);
