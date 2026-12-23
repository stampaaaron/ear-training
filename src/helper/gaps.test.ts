import { describe, expect, it } from 'vitest';
import { pickGaps } from './gaps';

describe('pickGaps', () => {
  // The table in docs/cadence-rules.md
  it.each([
    [8, 0, 6],
    [8, 0.7, 2],
    [12, 0, 10],
    [12, 0.7, 3],
  ])('%i bars with %d prefilled leave %i gaps', (length, prefill, gaps) => {
    expect(pickGaps(length, prefill)).toHaveLength(gaps);
  });

  it('never leaves the first or last chord open and keeps the order', () => {
    for (let i = 0; i < 200; i++) {
      const gaps = pickGaps(8, 0.5);
      expect(gaps).toEqual([...gaps].sort((a, b) => a - b));
      expect(gaps.every((gap) => gap > 0 && gap < 7)).toBe(true);
      expect(new Set(gaps).size).toBe(gaps.length);
    }
  });

  it('keeps one of the wanted positions open', () => {
    for (let i = 0; i < 200; i++) {
      const gaps = pickGaps(8, 0.7, Math.random, [2, 5]);
      expect(gaps).toHaveLength(2);
      expect(gaps.includes(2) || gaps.includes(5)).toBe(true);
    }
  });

  it('caps the prefilled share', () => {
    expect(pickGaps(8, 1)).toHaveLength(2);
  });
});
