import {
  ChordFunction,
  chordFunctionChords,
  chordFunctionRoots,
} from './cadence';
import { intervalDistanceMap } from './interval';

export const BASS_LOWEST = 40; // E2
export const UPPER_RANGE: [number, number] = [52, 76]; // E3 - E5

export type CadenceVoicing = {
  bass: number;
  upper: number[];
};

// Every close position of these pitch classes which fits into the upper range.
const getClosePositions = (pitchClasses: number[]) => {
  const [low, high] = UPPER_RANGE;
  const positions: number[][] = [];

  for (let bottom = low; bottom <= high; bottom++) {
    if (!pitchClasses.includes(bottom % 12)) continue;

    const voices = pitchClasses
      .map((pc) => bottom + ((pc - (bottom % 12) + 12) % 12))
      .sort((a, b) => a - b);

    if (voices[voices.length - 1] <= high) positions.push(voices);
  }

  return positions;
};

export const getMovement = (from: number[], to: number[]) =>
  to.reduce((sum, note, i) => sum + Math.abs(note - from[i]), 0);

/**
 * Root in the bass, three upper voices (3rd, 5th, 7th or 6th) which move as
 * little as possible from one chord to the next. `keyNote` is any MIDI note of
 * the tonic.
 */
export function voiceCadence(
  cadence: readonly ChordFunction[],
  keyNote: number,
  random: () => number = Math.random
): CadenceVoicing[] {
  const voicings: CadenceVoicing[] = [];

  for (const chordFunction of cadence) {
    const root =
      (keyNote + intervalDistanceMap[chordFunctionRoots[chordFunction]]) % 12;

    const positions = getClosePositions(
      chordFunctionChords[chordFunction].intervals
        .filter((interval) => interval !== '1')
        .map((interval) => (root + intervalDistanceMap[interval]) % 12)
    );

    const previous = voicings[voicings.length - 1]?.upper;
    const upper = previous
      ? positions.reduce((best, position) =>
          getMovement(previous, position) < getMovement(previous, best)
            ? position
            : best
        )
      : positions[Math.floor(random() * positions.length)];

    voicings.push({
      bass: BASS_LOWEST + ((root - (BASS_LOWEST % 12) + 12) % 12),
      upper,
    });
  }

  return voicings;
}
