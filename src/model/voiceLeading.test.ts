import { describe, expect, it } from 'vitest';
import { chordFunctions } from './cadence';
import {
  BASS_LOWEST,
  getMovement,
  UPPER_RANGE,
  voiceCadence,
} from './voiceLeading';

const pitchClasses = (notes: number[]) =>
  notes.map((n) => n % 12).sort((a, b) => a - b);

describe('voiceCadence', () => {
  it('plays root, third, fifth and seventh', () => {
    const [chord] = voiceCadence(['Ij7'], 60);
    expect(chord.bass % 12).toBe(0);
    expect(pitchClasses(chord.upper)).toEqual([4, 7, 11]);
  });

  it('plays the sixth instead of the seventh for I6', () => {
    const [chord] = voiceCadence(['I6'], 60);
    expect(pitchClasses(chord.upper)).toEqual([4, 7, 9]);
  });

  it('moves the upper voices as little as possible in a II-V-I', () => {
    const voicings = voiceCadence(['IIm7', 'V7', 'Ij7'], 60, () => 0.5);

    voicings.slice(1).forEach(({ upper }, i) => {
      expect(getMovement(voicings[i].upper, upper)).toBeLessThanOrEqual(6);
    });
  });

  it('stays within its ranges in every key', () => {
    for (let key = 48; key < 60; key++) {
      for (const { bass, upper } of voiceCadence(chordFunctions, key)) {
        expect(bass).toBeGreaterThanOrEqual(BASS_LOWEST);
        expect(bass).toBeLessThan(BASS_LOWEST + 12);
        expect(upper).toHaveLength(3);
        expect(upper[0]).toBeGreaterThanOrEqual(UPPER_RANGE[0]);
        expect(upper[2]).toBeLessThanOrEqual(UPPER_RANGE[1]);
      }
    }
  });
});
