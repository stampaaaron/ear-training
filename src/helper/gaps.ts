export const MAX_PREFILL = 0.7;

/**
 * Positions the player has to fill in, in playing order. The first and last
 * chord are always given; of the rest, the `prefill` share (rounded down) is
 * given too.
 */
export function pickGaps(
  length: number,
  prefill: number,
  random: () => number = Math.random
): number[] {
  const inner = Array.from({ length: length - 2 }, (_, i) => i + 1);
  const share = Math.min(Math.max(prefill, 0), MAX_PREFILL);
  const prefilled = Math.floor(inner.length * share);

  for (let i = 0; i < prefilled; i++) {
    inner.splice(Math.floor(random() * inner.length), 1);
  }

  return inner;
}
