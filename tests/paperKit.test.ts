import { describe, expect, it } from 'vitest';
import {
  hashSeed,
  mulberry32,
  sampleFlapRise,
  shadePaper,
  tintPaper,
} from '../src/rpg/paperKit';

describe('paperKit', () => {
  it('samples FlapSpring rise from 0 through overshoot and settles cleanly at 1', () => {
    expect(sampleFlapRise(0)).toBe(0);
    expect(sampleFlapRise(-0.1)).toBe(0);

    let peak = 0;
    for (let t = 0; t <= 1; t += 0.02) {
      peak = Math.max(peak, sampleFlapRise(t, 0.88));
    }
    expect(peak).toBeGreaterThan(1.02);
    expect(peak).toBeLessThanOrEqual(1.15);
    expect(sampleFlapRise(0.9, 0.88)).toBe(1);
    expect(sampleFlapRise(0.95)).toBe(1);
  });

  it('produces deterministic seeded PRNG values', () => {
    const a = mulberry32(hashSeed('floor', 3, 4));
    const b = mulberry32(hashSeed('floor', 3, 4));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('shades toward warm umber and tints toward cream (never pure black or white)', () => {
    const shaded = shadePaper('#b6895e', 0.25);
    const tinted = tintPaper('#b6895e', 0.25);
    expect(shaded).not.toBe('#000000');
    expect(tinted).not.toBe('#ffffff');
    expect(shaded).not.toBe('#b6895e');
    expect(tinted).not.toBe('#b6895e');
  });
});
