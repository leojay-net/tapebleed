import { describe, it, expect } from 'vitest';
import {
  computeColorCorrection,
  blendCorrection,
  smoothCorrection,
  NEUTRAL_COLOR_CORRECTION,
} from '../../src/restore/colorStatistics';

function framePixels(pixels: ReadonlyArray<readonly [number, number, number]>): Uint8ClampedArray {
  const data = new Uint8ClampedArray(pixels.length * 4);
  pixels.forEach((pixel, pixelIndex) => data.set([pixel[0], pixel[1], pixel[2], 255], pixelIndex * 4));
  return data;
}

function repeated(pixel: readonly [number, number, number], count: number): ReadonlyArray<readonly [number, number, number]> {
  return Array.from({ length: count }, () => pixel);
}

describe('computeColorCorrection', () => {
  it('returns a neutral correction for an empty frame', () => {
    expect(computeColorCorrection(new Uint8ClampedArray(0), 0)).toEqual(NEUTRAL_COLOR_CORRECTION);
  });

  it('stretches a washed-out frame by raising the black point and lowering the white point', () => {
    const washedOut = [...repeated([60, 60, 60], 50), ...repeated([180, 180, 180], 50)];
    const correction = computeColorCorrection(framePixels(washedOut), washedOut.length);
    expect(correction.channelBlackPoint[0]).toBeCloseTo(60 / 255, 1);
    expect(correction.channelWhitePoint[0]).toBeCloseTo(180 / 255, 1);
  });

  it('measures a pink tint in the brightest pixels as a lower green white point', () => {
    const pink = [...repeated([40, 30, 40], 50), ...repeated([250, 170, 200], 50)];
    const correction = computeColorCorrection(framePixels(pink), pink.length);
    expect(correction.channelWhitePoint[1]).toBeLessThan(correction.channelWhitePoint[0]);
    expect(correction.channelWhitePoint[1]).toBeLessThan(correction.channelWhitePoint[2]);
  });

  it('measures a tint in the darkest pixels as a raised black point for that channel', () => {
    const tintedShadows = [...repeated([70, 20, 30], 50), ...repeated([200, 200, 200], 50)];
    const correction = computeColorCorrection(framePixels(tintedShadows), tintedShadows.length);
    expect(correction.channelBlackPoint[0]).toBeGreaterThan(correction.channelBlackPoint[1]);
  });

  it('keeps every channel span above the minimum even for a flat frame', () => {
    const flat = repeated([128, 128, 128], 100);
    const correction = computeColorCorrection(framePixels(flat), flat.length);
    for (let channelIndex = 0; channelIndex < 3; channelIndex += 1) {
      const span = (correction.channelWhitePoint[channelIndex] ?? 0) - (correction.channelBlackPoint[channelIndex] ?? 0);
      expect(span).toBeGreaterThanOrEqual(0.2);
    }
  });

  it('ignores pixels beyond the usable count', () => {
    const usable = repeated([100, 100, 100], 50);
    const noisyTail = repeated([255, 255, 255], 50);
    const correction = computeColorCorrection(framePixels([...usable, ...noisyTail]), 50);
    expect(correction.channelWhitePoint[0]).toBeLessThan(0.7);
  });
});

describe('blendCorrection', () => {
  it('returns neutral at zero strength and the full correction at full strength', () => {
    const frame = [...repeated([60, 60, 60], 50), ...repeated([180, 180, 180], 50)];
    const correction = computeColorCorrection(framePixels(frame), frame.length);
    expect(blendCorrection(correction, 0)).toEqual(NEUTRAL_COLOR_CORRECTION);
    expect(blendCorrection(correction, 1)).toEqual(correction);
  });
});

describe('smoothCorrection', () => {
  it('moves part of the way toward the next measurement', () => {
    const frame = [...repeated([60, 60, 60], 50), ...repeated([180, 180, 180], 50)];
    const target = computeColorCorrection(framePixels(frame), frame.length);
    const smoothed = smoothCorrection(NEUTRAL_COLOR_CORRECTION, target, 0.5);
    expect(smoothed.channelBlackPoint[0]).toBeGreaterThan(0);
    expect(smoothed.channelBlackPoint[0]).toBeLessThan(target.channelBlackPoint[0]);
  });
});
