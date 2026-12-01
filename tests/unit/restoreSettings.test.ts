import { describe, it, expect } from 'vitest';
import { clampRestoreSettings, DEFAULT_RESTORE_SETTINGS } from '../../src/restore/restoreSettings';

describe('clampRestoreSettings', () => {
  it('keeps the default settings unchanged', () => {
    expect(clampRestoreSettings(DEFAULT_RESTORE_SETTINGS)).toEqual(DEFAULT_RESTORE_SETTINGS);
  });

  it('clamps every value into its documented range', () => {
    const clamped = clampRestoreSettings({
      colorCorrection: 4,
      noiseReduction: -2,
      sharpness: 9,
      dropoutRepair: -1,
      cropBottomLines: 400,
      chromaShiftTexels: -3,
      comparePosition: 3,
    });
    expect(clamped).toEqual({
      colorCorrection: 1,
      noiseReduction: 0,
      sharpness: 1,
      dropoutRepair: 0,
      cropBottomLines: 24,
      chromaShiftTexels: 0,
      comparePosition: 1,
    });
  });
});
