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
