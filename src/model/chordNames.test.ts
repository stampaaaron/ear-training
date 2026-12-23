import { describe, expect, it } from 'vitest';
import { ChordFunction, chordFunctions } from './cadence';
import { getChordSymbol } from './chordNames';

const inKey = (key: number, functions: ChordFunction[]) =>
  functions.map((f) => getChordSymbol(f, key));

describe('getChordSymbol', () => {
  it('names the diatonic chords of C', () => {
    expect(inKey(60, ['I6', 'Ij7', 'IIm7', 'IVj7', 'V7', 'VIIm7b5'])).toEqual([
      'C6',
      'Cmaj7',
      'Dm7',
      'Fmaj7',
      'G7',
      'Bm7b5',
    ]);
  });

  it('spells by degree', () => {
    expect(inKey(65, ['IVj7', 'subV7/I'])).toEqual(['B♭maj7', 'G♭7']);
    expect(inKey(62, ['IIIm7', 'VIIm7b5'])).toEqual(['F♯m7', 'C♯m7b5']);
  });

  it('never uses double accidentals', () => {
    // bII of D♭ would be E♭♭
    expect(inKey(61, ['subV7/I'])).toEqual(['D7']);

    for (let key = 0; key < 12; key++) {
      for (const f of chordFunctions) {
        expect(getChordSymbol(f, key)).not.toMatch(/♭♭|♯♯|undefined/);
      }
    }
  });
});
