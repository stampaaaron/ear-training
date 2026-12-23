export const MAX_PREFILL = 0.7;

/**
 * Positions the player has to fill in, in playing order. The first and last
 * chord are always given; of the rest, the `prefill` share (rounded down) is
 * given too. At least one of the `wanted` positions stays open, if there is any
 * among them.
 */
export function pickGaps(
  length: number,
  prefill: number,
  random: () => number = Math.random,
  wanted: number[] = []
): number[] {
  const inner = Array.from({ length: length - 2 }, (_, i) => i + 1);
  const share = Math.min(Math.max(prefill, 0), MAX_PREFILL);
  const prefilled = Math.floor(inner.length * share);

  const candidates = inner.filter((position) => wanted.includes(position));
  const kept = candidates[Math.floor(random() * candidates.length)];

  for (let i = 0; i < prefilled; i++) {
    const others = inner.filter((position) => position !== kept);
    const given = others[Math.floor(random() * others.length)];
    inner.splice(inner.indexOf(given), 1);
  }

  return inner;
}
