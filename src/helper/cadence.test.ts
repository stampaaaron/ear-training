import { describe, expect, it } from 'vitest';
import {
  ChordFunction,
  cadenceSets,
  chordFunctions,
  dominantContinuations,
  isDominant,
  isTonic,
} from '../model/cadence';
import {
  generateCadence,
  generateFocusedCadence,
  getFocusFunctions,
  getFocusPositions,
  getUnusableFunctions,
} from './cadence';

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

describe('focus chords', () => {
  const functionsOf = (key: string) =>
    cadenceSets.find((s) => s.key === key)!.options!.map(({ name }) => name);

  it('are those of the most advanced group in the set', () => {
    const substitutes = getFocusFunctions(
      functionsOf('cadence-substitute-dominants'),
      8
    );
    expect(substitutes).toHaveLength(6);
    expect(substitutes.every((f) => f.startsWith('subV7/'))).toBe(true);

    expect(getFocusFunctions(['Ij7', 'IIm7', 'V7', 'V7/V'], 8)).toEqual([
      'V7/V',
    ]);
    expect(getFocusFunctions(functionsOf('cadence-diatonic'), 8)).toEqual([]);
  });

  it('leave out chords which can never occur', () => {
    expect(getFocusFunctions(['Ij7', 'IIm7', 'V7', 'V7/III'], 8)).toEqual([]);
  });

  it.each([8, 12])(
    'are not left to the final dominant in %i bars',
    (length) => {
      const random = seededRandom(length);
      const functions = functionsOf('cadence-substitute-dominants');
      const focus = getFocusFunctions(functions, length);

      for (let i = 0; i < 500; i++) {
        const cadence = generateFocusedCadence(
          functions,
          length,
          focus,
          random
        )!;
        expect(getFocusPositions(cadence, focus)).not.toHaveLength(0);
      }
    }
  );

  it.each([8, 12])('occur in every cadence of %i bars', (length) => {
    const random = seededRandom(length);
    const functions: ChordFunction[] = [
      ...functionsOf('cadence-diatonic'),
      'V7/III',
    ];

    for (let i = 0; i < 500; i++) {
      const cadence = generateFocusedCadence(
        functions,
        length,
        ['V7/III'],
        random
      )!;
      expectInvariants(cadence, functions, length);
      expect(cadence).toContain('V7/III');
    }
  });
});
