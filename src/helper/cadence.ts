import {
  ChordFunction,
  getRelation,
  isTonic,
  Relation,
  relationWeights,
} from '../model/cadence';

type Random = () => number;

const pick = <T>(items: readonly T[], random: Random): T =>
  items[Math.floor(random() * items.length)];

const isFinalDominant = (f: ChordFunction) => f === 'V7' || f === 'subV7/I';

// Functions of the set which may stand at `position` in front of `next`.
const getPredecessors = (
  functions: readonly ChordFunction[],
  next: ChordFunction,
  position: number,
  length: number
) =>
  functions.filter(
    (f) =>
      getRelation(f, next) !== null &&
      (position !== 0 || isTonic(f)) &&
      (position !== length - 2 || isFinalDominant(f))
  );

// Picks a relation by weight, then one of its chords uniformly.
const pickPredecessor = (
  candidates: ChordFunction[],
  next: ChordFunction,
  random: Random
) => {
  const byRelation = new Map<Relation, ChordFunction[]>();
  for (const candidate of candidates) {
    const relation = getRelation(candidate, next)!;
    byRelation.set(relation, [...(byRelation.get(relation) ?? []), candidate]);
  }

  const relations = [...byRelation.keys()];
  let threshold =
    random() * relations.reduce((sum, r) => sum + relationWeights[r], 0);
  const relation =
    relations.find((r) => (threshold -= relationWeights[r]) < 0) ??
    relations[relations.length - 1];

  return pick(byRelation.get(relation)!, random);
};

/**
 * Generates a cadence backwards, starting at the final tonic. Returns null if
 * the set allows no cadence of this length.
 */
export function generateCadence(
  functions: readonly ChordFunction[],
  length: number,
  random: Random = Math.random
): ChordFunction[] | null {
  const deadEnds = new Set<string>();

  // Chords from the start up to `position - 1`, leading into `next`.
  const leadInto = (
    next: ChordFunction,
    position: number
  ): ChordFunction[] | null => {
    if (position < 0) return [];

    const key = `${position}:${next}`;
    if (deadEnds.has(key)) return null;

    let candidates = getPredecessors(functions, next, position, length);

    while (candidates.length) {
      const chord = pickPredecessor(candidates, next, random);
      const before = leadInto(chord, position - 1);
      if (before) return [...before, chord];
      candidates = candidates.filter((c) => c !== chord);
    }

    deadEnds.add(key);
    return null;
  };

  let endings = functions.filter(isTonic);

  while (endings.length) {
    const ending = pick(endings, random);
    const before = leadInto(ending, length - 2);
    if (before) return [...before, ending];
    endings = endings.filter((f) => f !== ending);
  }

  return null;
}

/**
 * What a set is really about: the chords of its most advanced group which can
 * occur at all. A purely diatonic set has none.
 */
export function getFocusFunctions(
  functions: readonly ChordFunction[],
  length: number
): ChordFunction[] {
  const unusable = getUnusableFunctions(functions, length);
  const usable = functions.filter((f) => !unusable.includes(f));

  const substitutes = usable.filter((f) => f.startsWith('subV7/'));
  return substitutes.length
    ? substitutes
    : usable.filter((f) => f.startsWith('V7/'));
}

/**
 * Where the focus chords of a cadence are. The dominant before the final tonic
 * does not count, or the chord to find would often be in the same place.
 */
export const getFocusPositions = (
  cadence: readonly ChordFunction[],
  focus: readonly ChordFunction[]
) =>
  cadence.flatMap((f, i) =>
    i < cadence.length - 2 && focus.includes(f) ? [i] : []
  );

// Rare chords need several tries. The limit only guards against endless loops.
const MAX_ATTEMPTS = 500;

/**
 * Like `generateCadence`, but with at least one of the `focus` chords before the
 * final dominant.
 * The weights stay as they are: cadences without any are simply discarded.
 */
export function generateFocusedCadence(
  functions: readonly ChordFunction[],
  length: number,
  focus: readonly ChordFunction[],
  random: Random = Math.random
): ChordFunction[] | null {
  let cadence = generateCadence(functions, length, random);

  for (let attempt = 1; attempt < MAX_ATTEMPTS; attempt++) {
    if (!cadence || !focus.length || getFocusPositions(cadence, focus).length) {
      break;
    }
    cadence = generateCadence(functions, length, random);
  }

  return cadence;
}

/** Functions of the set which can never occur in a cadence of this length. */
export function getUnusableFunctions(
  functions: readonly ChordFunction[],
  length: number
): ChordFunction[] {
  // Per position, the chords from which the final tonic can still be reached…
  const towardsEnd: ChordFunction[][] = [];
  towardsEnd[length - 1] = functions.filter(isTonic);
  for (let position = length - 2; position >= 0; position--) {
    towardsEnd[position] = functions.filter((f) =>
      towardsEnd[position + 1].some((next) =>
        getPredecessors(functions, next, position, length).includes(f)
      )
    );
  }

  // …narrowed down to those which can also be reached from the start.
  const used = new Set<ChordFunction>();
  let reachable = towardsEnd[0];
  reachable.forEach((f) => used.add(f));
  for (let position = 1; position < length; position++) {
    reachable = towardsEnd[position].filter((next) =>
      reachable.some((previous) => getRelation(previous, next) !== null)
    );
    reachable.forEach((f) => used.add(f));
  }

  return functions.filter((f) => !used.has(f));
}
