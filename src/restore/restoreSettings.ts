export interface RestoreSettings {
  colorCorrection: number;
  noiseReduction: number;
  sharpness: number;
  dropoutRepair: number;
  cropBottomLines: number;
  chromaShiftTexels: number;
  comparePosition: number;
}

export const UNIT_RANGE_MIN = 0;
export const UNIT_RANGE_MAX = 1;
export const CROP_BOTTOM_LINES_MIN = 0;
export const CROP_BOTTOM_LINES_MAX = 24;
export const CHROMA_SHIFT_MIN = 0;
export const CHROMA_SHIFT_MAX = 6;

export const DEFAULT_RESTORE_SETTINGS: RestoreSettings = {
  colorCorrection: 0.8,
  noiseReduction: 0.6,
  sharpness: 0.6,
  dropoutRepair: 0.8,
  cropBottomLines: 8,
  chromaShiftTexels: 2,
  comparePosition: 0,
};

export function clampRestoreSettings(settings: RestoreSettings): RestoreSettings {
  return {
    colorCorrection: clamp(settings.colorCorrection, UNIT_RANGE_MIN, UNIT_RANGE_MAX),
    noiseReduction: clamp(settings.noiseReduction, UNIT_RANGE_MIN, UNIT_RANGE_MAX),
    sharpness: clamp(settings.sharpness, UNIT_RANGE_MIN, UNIT_RANGE_MAX),
    dropoutRepair: clamp(settings.dropoutRepair, UNIT_RANGE_MIN, UNIT_RANGE_MAX),
    cropBottomLines: clamp(settings.cropBottomLines, CROP_BOTTOM_LINES_MIN, CROP_BOTTOM_LINES_MAX),
    chromaShiftTexels: clamp(settings.chromaShiftTexels, CHROMA_SHIFT_MIN, CHROMA_SHIFT_MAX),
    comparePosition: clamp(settings.comparePosition, UNIT_RANGE_MIN, UNIT_RANGE_MAX),
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
