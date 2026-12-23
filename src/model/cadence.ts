import { QuizOptionBase, QuizSet } from '../store/sets';
import { Chord, seventhChords } from './chord';
import { Interval } from './interval';

// The rules behind these tables are described in docs/cadence-rules.md.

export const tonicFunctions = ['I6', 'Ij7'] as const;
export const diatonicFunctions = [
  'IIm7',
  'IIIm7',
  'IVj7',
  'V7',
  'VIm7',
  'VIIm7b5',
] as const;
export const secondaryDominantFunctions = [
  'V7/II',
  'V7/III',
  'V7/IV',
  'V7/V',
  'V7/VI',
] as const;
export const substituteDominantFunctions = [
  'subV7/I',
  'subV7/II',
  'subV7/III',
  'subV7/IV',
  'subV7/V',
  'subV7/VI',
] as const;

export const chordFunctions = [
  ...tonicFunctions,
  ...diatonicFunctions,
  ...secondaryDominantFunctions,
  ...substituteDominantFunctions,
] as const;

export type ChordFunction = (typeof chordFunctions)[number];
export type SubstituteDominant = (typeof substituteDominantFunctions)[number];
export type Dominant =
  | 'V7'
  | (typeof secondaryDominantFunctions)[number]
  | SubstituteDominant;

export const isTonic = (f: ChordFunction) =>
  (tonicFunctions as readonly ChordFunction[]).includes(f);

// Root of each function, relative to the key.
export const chordFunctionRoots: Record<ChordFunction, Interval> = {
  I6: '1',
  Ij7: '1',
  IIm7: '2',
  IIIm7: '3',
  IVj7: '4',
  V7: '5',
  VIm7: '6',
  VIIm7b5: '7',
  'V7/II': '6',
  'V7/III': '7',
  'V7/IV': '1',
  'V7/V': '2',
  'V7/VI': '3',
  'subV7/I': 'b2',
  'subV7/II': 'b3',
  'subV7/III': '4',
  'subV7/IV': 'b5',
  'subV7/V': 'b6',
  'subV7/VI': 'b7',
};

const dominant7 = seventhChords['maj.b7'];
const minor7 = seventhChords['min.b7'];
const major7 = seventhChords['maj.7'];

export const chordFunctionChords: Record<ChordFunction, Chord> = {
  I6: seventhChords['maj.6'],
  Ij7: major7,
  IIm7: minor7,
  IIIm7: minor7,
  IVj7: major7,
  V7: dominant7,
  VIm7: minor7,
  VIIm7b5: seventhChords['dim.b7'],
  'V7/II': dominant7,
  'V7/III': dominant7,
  'V7/IV': dominant7,
  'V7/V': dominant7,
  'V7/VI': dominant7,
  'subV7/I': dominant7,
  'subV7/II': dominant7,
  'subV7/III': dominant7,
  'subV7/IV': dominant7,
  'subV7/V': dominant7,
  'subV7/VI': dominant7,
};

type Continuation = {
  resolution: readonly ChordFunction[];
  chain: readonly Dominant[];
};

export const dominantContinuations: Record<Dominant, Continuation> = {
  V7: { resolution: tonicFunctions, chain: ['V7/IV', 'subV7/IV'] },
  'V7/II': { resolution: ['IIm7'], chain: ['V7/V', 'subV7/V'] },
  'V7/III': { resolution: ['IIIm7'], chain: ['V7/VI', 'subV7/VI'] },
  'V7/IV': { resolution: ['IVj7'], chain: ['subV7/III', 'V7/III'] },
  'V7/V': { resolution: ['V7'], chain: ['subV7/I'] },
  'V7/VI': { resolution: ['VIm7'], chain: ['V7/II', 'subV7/II'] },
  'subV7/I': { resolution: tonicFunctions, chain: ['V7/IV', 'subV7/IV'] },
  'subV7/II': { resolution: ['IIm7'], chain: ['V7/V', 'subV7/V'] },
  'subV7/III': { resolution: ['IIIm7'], chain: ['V7/VI', 'subV7/VI'] },
  'subV7/IV': { resolution: ['IVj7'], chain: ['subV7/III', 'V7/III'] },
  'subV7/V': { resolution: ['V7'], chain: ['subV7/I'] },
  'subV7/VI': { resolution: ['VIm7'], chain: ['V7/II', 'subV7/II'] },
};

export const isDominant = (f: ChordFunction): f is Dominant =>
  f in dominantContinuations;

export const relationWeights = {
  twoFive: 40,
  twoSubFive: 40,
  resolution: 35,
  diatonicFifth: 25,
  substituteResolution: 15,
  dominantChain: 15,
  fromTonic: 15,
  subdominantDominant: 30,
  diatonicStep: 10,
  colorChange: 10,
  free: 5,
};

export type Relation = keyof typeof relationWeights;

type Pair = `${ChordFunction}>${ChordFunction}`;

const twoFive = new Set<Pair>([
  'IIm7>V7',
  'IIIm7>V7/II',
  'VIm7>V7/V',
  'VIIm7b5>V7/VI',
]);
const twoSubFive = new Set<Pair>([
  'IIm7>subV7/I',
  'IIIm7>subV7/II',
  'VIm7>subV7/V',
  'VIIm7b5>subV7/VI',
]);
const diatonicFifth = new Set<Pair>([
  'I6>IVj7',
  'Ij7>IVj7',
  'IVj7>VIIm7b5',
  'VIIm7b5>IIIm7',
  'IIIm7>VIm7',
  'VIm7>IIm7',
]);
const diatonicStep = new Set<Pair>([
  'IIm7>IIIm7',
  'IIIm7>IIm7',
  'IIIm7>IVj7',
  'IVj7>IIIm7',
]);
const colorChange = new Set<Pair>(['IVj7>subV7/III']);

const isFreeChoice = (f: ChordFunction) =>
  f !== 'V7' && (diatonicFunctions as readonly ChordFunction[]).includes(f);

/**
 * The strongest relation that allows `previous` to be followed by `next`, or
 * null if that succession is not allowed at all.
 */
export const getRelation = (
  previous: ChordFunction,
  next: ChordFunction
): Relation | null => {
  // No direct repetition of a degree (I6 and Ij7 share one).
  if (previous === next || (isTonic(previous) && isTonic(next))) return null;

  const pair: Pair = `${previous}>${next}`;
  const matches: Relation[] = [];

  if (twoFive.has(pair)) matches.push('twoFive');
  if (twoSubFive.has(pair)) matches.push('twoSubFive');
  if (diatonicFifth.has(pair)) matches.push('diatonicFifth');
  if (diatonicStep.has(pair)) matches.push('diatonicStep');
  if (pair === 'IVj7>V7') matches.push('subdominantDominant');
  if (colorChange.has(pair)) matches.push('colorChange');
  if (isTonic(previous)) matches.push('fromTonic');

  if (isDominant(previous)) {
    const { resolution, chain } = dominantContinuations[previous];
    if (resolution.includes(next)) {
      matches.push(
        previous.startsWith('subV') ? 'substituteResolution' : 'resolution'
      );
    }
    if ((chain as readonly ChordFunction[]).includes(next)) {
      matches.push('dominantChain');
    }
  }

  if (!matches.length) return isFreeChoice(previous) ? 'free' : null;

  return matches.reduce((best, relation) =>
    relationWeights[relation] > relationWeights[best] ? relation : best
  );
};

type CadenceGroup = 'tonic' | 'diatonic' | 'secondary' | 'substitute';

export const cadenceGroupNaming: { [K in CadenceGroup]: string } = {
  tonic: 'Tonic',
  diatonic: 'Diatonic',
  secondary: 'Secondary dominants',
  substitute: 'Substitute dominants',
};

export type CadenceOption = QuizOptionBase<CadenceGroup> & {
  name: ChordFunction;
};

const toOptions = (
  functions: readonly ChordFunction[],
  group: CadenceGroup
): CadenceOption[] => functions.map((name) => ({ name, group }));

const tonics = toOptions(tonicFunctions, 'tonic');
const diatonics = toOptions(diatonicFunctions, 'diatonic');
const secondaryDominants = toOptions(secondaryDominantFunctions, 'secondary');
const substituteDominants = toOptions(
  substituteDominantFunctions,
  'substitute'
);

export const allCadenceOptions = [
  ...tonics,
  ...diatonics,
  ...secondaryDominants,
  ...substituteDominants,
];

const toSet = (
  key: string,
  label: string,
  options: CadenceOption[]
): QuizSet<CadenceOption> => ({
  key,
  label,
  options,
  description: { names: options.map(({ name }) => name) },
});

// Keys have to be unique across all modes, hence the prefix.
export const cadenceSets = [
  toSet('cadence-basic', 'Basic cadences', [
    ...tonics,
    ...diatonics.filter(({ name }) =>
      ['IIm7', 'IVj7', 'V7', 'VIm7'].includes(name)
    ),
  ]),
  toSet('cadence-diatonic', 'Diatonic', [...tonics, ...diatonics]),
  toSet('cadence-secondary-dominants', 'With secondary dominants', [
    ...tonics,
    ...diatonics,
    ...secondaryDominants,
  ]),
  toSet(
    'cadence-substitute-dominants',
    'With substitute dominants',
    allCadenceOptions
  ),
];
