import { describe, expect, it } from 'vitest';
import {
  ChordFunction,
  cadenceSets,
  chordFunctions,
  dominantContinuations,
  isDominant,
  isTonic,
} from '../model/cadence';
import { generateCadence, getUnusableFunctions } from './cadence';

// Deterministic, so that a failure can be reproduced.
const seededRandom = (seed: number) => () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};

const expectInvariants = (
  cadence: ChordFunction[],
  functions: readonly ChordFunction[],
  length: number
) => {
  const text = cadence.join(' ');
  expect(cadence, text).toHaveLength(length);
  expect(isTonic(cadence[0]), text).toBe(true);
  expect(isTonic(cadence[length - 1]), text).toBe(true);
  expect(['V7', 'subV7/I'], text).toContain(cadence[length - 2]);
  cadence.forEach((chord) => expect(functions, text).toContain(chord));

  cadence.slice(1).forEach((next, i) => {
    const previous = cadence[i];
    expect(next, text).not.toBe(previous);
    expect(isTonic(previous) && isTonic(next), text).toBe(false);

    if (isDominant(previous)) {
      const { resolution, chain } = dominantContinuations[previous];
      expect([...resolution, ...chain], text).toContain(next);
    }
  });
};

describe.each(cadenceSets)('$label', ({ options }) => {
  const functions = options!.map(({ name }) => name);

  it.each([8, 12])('keeps the invariants over %i bars', (length) => {
    const random = seededRandom(length);

    for (let i = 0; i < 2000; i++) {
      const cadence = generateCadence(functions, length, random);
      expectInvariants(cadence!, functions, length);
    }
  });

  it('can use every chord over 8 bars', () => {
    expect(getUnusableFunctions(functions, 8)).toEqual([]);
  });
});

describe('custom sets', () => {
  it('keeps the invariants for arbitrary selections', () => {
    const random = seededRandom(7);

    for (let i = 0; i < 2000; i++) {
      const functions = chordFunctions.filter(() => random() < 0.5);

      for (const length of [8, 12]) {
        const cadence = generateCadence(functions, length, random);
        if (cadence) expectInvariants(cadence, functions, length);
      }
    }
  });

  it('returns null without a final dominant', () => {
    expect(generateCadence(['Ij7', 'IIm7', 'IVj7'], 4)).toBeNull();
  });

  it('returns null if the start cannot be connected', () => {
    expect(generateCadence(['Ij7', 'V7'], 4)).toBeNull();
  });

  it('reports chords which have nowhere to go', () => {
    expect(getUnusableFunctions(['Ij7', 'IIm7', 'V7', 'V7/III'], 8)).toEqual([
      'V7/III',
    ]);
  });
});
