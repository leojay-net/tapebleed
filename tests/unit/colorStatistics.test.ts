import { describe, it, expect } from 'vitest';
import {
  computeColorCorrection,
  blendCorrection,
  smoothCorrection,
  NEUTRAL_COLOR_CORRECTION,
} from '../../src/restore/colorStatistics';

function solidPixels(red: number, green: number, blue: number, pixelCount: number): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(pixelCount * 4);
  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) {
    pixels.set([red, green, blue, 255], pixelIndex * 4);
  }
  return pixels;
}

describe('computeColorCorrection', () => {
  it('returns a neutral correction for an empty frame', () => {
    expect(computeColorCorrection(new Uint8ClampedArray(0), 0)).toEqual(NEUTRAL_COLOR_CORRECTION);
  });

  it('leaves a neutral gray frame untouched', () => {
    const correction = computeColorCorrection(solidPixels(120, 120, 120, 100), 100);
    expect(correction.channelGain).toEqual([1, 1, 1]);
  });

  it('pulls a pink cast back toward neutral by lowering red and raising green', () => {
    const correction = computeColorCorrection(solidPixels(200, 120, 180, 100), 100);
    expect(correction.channelGain[0]).toBeLessThan(1);
    expect(correction.channelGain[1]).toBeGreaterThan(1);
  });

  it('keeps gains inside the allowed range for extreme colour casts', () => {
    const correction = computeColorCorrection(solidPixels(250, 2, 2, 100), 100);
    for (const gain of correction.channelGain) {
      expect(gain).toBeGreaterThanOrEqual(0.55);
      expect(gain).toBeLessThanOrEqual(1.8);
    }
  });

  it('ignores pixels beyond the usable count', () => {
    const usable = solidPixels(100, 100, 100, 50);
    const noisyTail = solidPixels(255, 255, 255, 50);
    const combined = new Uint8ClampedArray(usable.length + noisyTail.length);
    combined.set(usable, 0);
    combined.set(noisyTail, usable.length);
    expect(computeColorCorrection(combined, 50).whitePoint).toBeLessThan(0.5 + 0.21);
  });

  it('measures a raised black point from a washed-out frame', () => {
    const correction = computeColorCorrection(solidPixels(40, 40, 40, 100), 100);
    expect(correction.blackPoint).toBeCloseTo(40 / 255, 1);
  });
});

describe('blendCorrection', () => {
  it('returns neutral at zero strength and the full correction at full strength', () => {
    const correction = computeColorCorrection(solidPixels(200, 120, 180, 100), 100);
    expect(blendCorrection(correction, 0)).toEqual(NEUTRAL_COLOR_CORRECTION);
    expect(blendCorrection(correction, 1)).toEqual(correction);
  });
});

describe('smoothCorrection', () => {
  it('moves part of the way toward the next measurement', () => {
    const target = computeColorCorrection(solidPixels(200, 120, 180, 100), 100);
    const smoothed = smoothCorrection(NEUTRAL_COLOR_CORRECTION, target, 0.5);
    expect(smoothed.channelGain[1]).toBeGreaterThan(1);
    expect(smoothed.channelGain[1]).toBeLessThan(target.channelGain[1]);
  });
});
