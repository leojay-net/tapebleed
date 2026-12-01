import { describe, it, expect } from 'vitest';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { validateParameters } from '@/core/validation';
import {
  PRESET_MINT_CONDITION,
  PRESET_WELL_LOVED,
  PRESET_CURSED_TAPE,
  LUMA_GAIN_MIN,
  LUMA_GAIN_MAX,
  CHROMA_BANDWIDTH_MIN,
  CHROMA_BANDWIDTH_MAX,
  CHROMA_BLEED_MIN,
  CHROMA_BLEED_MAX,
  TRACKING_ERROR_MIN,
  TRACKING_ERROR_MAX,
  TRACKING_JITTER_MIN,
  TRACKING_JITTER_MAX,
  HEAD_SWITCHING_HEIGHT_MIN,
  HEAD_SWITCHING_HEIGHT_MAX,
  HEAD_SWITCHING_INTENSITY_MIN,
  HEAD_SWITCHING_INTENSITY_MAX,
  DROPOUT_FREQUENCY_MIN,
  DROPOUT_FREQUENCY_MAX,
  DROPOUT_SIZE_MIN,
  DROPOUT_SIZE_MAX,
  DROPOUT_COUNT_MIN,
  DROPOUT_COUNT_MAX,
  WOW_FREQUENCY_MIN,
  WOW_FREQUENCY_MAX,
  WOW_AMPLITUDE_MIN,
  WOW_AMPLITUDE_MAX,
  DATE_STAMP_POSITION_X_MIN,
  DATE_STAMP_POSITION_X_MAX,
  DATE_STAMP_POSITION_Y_MIN,
  DATE_STAMP_POSITION_Y_MAX,
  DATE_STAMP_OPACITY_MIN,
  DATE_STAMP_OPACITY_MAX,
  DATE_STAMP_TEXT_MAX_LENGTH,
  TAPE_HISS_GAIN_MIN,
  TAPE_HISS_GAIN_MAX,
  WOW_FLUTTER_DEPTH_MIN,
  WOW_FLUTTER_DEPTH_MAX,
  SATURATION_MIN,
  SATURATION_MAX,
  LOW_PASS_CUTOFF_MIN,
  LOW_PASS_CUTOFF_MAX,
} from '@/core/parameters';

const tapeParametersArbitrary = fc.record({
  lumaGainReduction: fc.double({ min: LUMA_GAIN_MIN, max: LUMA_GAIN_MAX, noNaN: true }),
  chromaBandwidthMHz: fc.double({ min: CHROMA_BANDWIDTH_MIN, max: CHROMA_BANDWIDTH_MAX, noNaN: true }),
  chromaBleedStrength: fc.double({ min: CHROMA_BLEED_MIN, max: CHROMA_BLEED_MAX, noNaN: true }),
  trackingErrorStrength: fc.double({ min: TRACKING_ERROR_MIN, max: TRACKING_ERROR_MAX, noNaN: true }),
  trackingJitterHz: fc.double({ min: TRACKING_JITTER_MIN, max: TRACKING_JITTER_MAX, noNaN: true }),
  headSwitchingNoiseHeight: fc.integer({ min: HEAD_SWITCHING_HEIGHT_MIN, max: HEAD_SWITCHING_HEIGHT_MAX }),
  headSwitchingNoiseIntensity: fc.double({ min: HEAD_SWITCHING_INTENSITY_MIN, max: HEAD_SWITCHING_INTENSITY_MAX, noNaN: true }),
  dropoutFrequency: fc.double({ min: DROPOUT_FREQUENCY_MIN, max: DROPOUT_FREQUENCY_MAX, noNaN: true }),
  dropoutSizePx: fc.integer({ min: DROPOUT_SIZE_MIN, max: DROPOUT_SIZE_MAX }),
  dropoutCount: fc.integer({ min: DROPOUT_COUNT_MIN, max: DROPOUT_COUNT_MAX }),
  wowFrequencyHz: fc.double({ min: WOW_FREQUENCY_MIN, max: WOW_FREQUENCY_MAX, noNaN: true }),
  wowAmplitudePx: fc.double({ min: WOW_AMPLITUDE_MIN, max: WOW_AMPLITUDE_MAX, noNaN: true }),
  dateStampEnabled: fc.boolean(),
  dateStampText: fc.string({ maxLength: DATE_STAMP_TEXT_MAX_LENGTH }),
  dateStampPositionX: fc.double({ min: DATE_STAMP_POSITION_X_MIN, max: DATE_STAMP_POSITION_X_MAX, noNaN: true }),
  dateStampPositionY: fc.double({ min: DATE_STAMP_POSITION_Y_MIN, max: DATE_STAMP_POSITION_Y_MAX, noNaN: true }),
  dateStampOpacity: fc.double({ min: DATE_STAMP_OPACITY_MIN, max: DATE_STAMP_OPACITY_MAX, noNaN: true }),
  tapeHissGainDb: fc.double({ min: TAPE_HISS_GAIN_MIN, max: TAPE_HISS_GAIN_MAX, noNaN: true }),
  wowFlutterDepth: fc.double({ min: WOW_FLUTTER_DEPTH_MIN, max: WOW_FLUTTER_DEPTH_MAX, noNaN: true }),
  saturationAmount: fc.double({ min: SATURATION_MIN, max: SATURATION_MAX, noNaN: true }),
  lowPassCutoffHz: fc.double({ min: LOW_PASS_CUTOFF_MIN, max: LOW_PASS_CUTOFF_MAX, noNaN: true }),
});

describe('Property 1: Preset Validation', () => {
  it('should validate PRESET_MINT_CONDITION successfully', () => {
    const result = validateParameters(PRESET_MINT_CONDITION);
    expect(result.success).toBe(true);
  });

  it('should validate PRESET_WELL_LOVED successfully', () => {
    const result = validateParameters(PRESET_WELL_LOVED);
    expect(result.success).toBe(true);
  });

  it('should validate PRESET_CURSED_TAPE successfully', () => {
    const result = validateParameters(PRESET_CURSED_TAPE);
    expect(result.success).toBe(true);
  });
});

describe('Property 2: Out-of-Range Parameter Rejection', () => {
  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should reject parameters with lumaGainReduction out of range',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const invalidParams = {
        ...params,
        lumaGainReduction: LUMA_GAIN_MAX + 1.0,
      };
      const result = validateParameters(invalidParams);
      expect(result.success).toBe(false);
    }
  );

  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should reject parameters with chromaBandwidthMHz out of range',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const invalidParams = {
        ...params,
        chromaBandwidthMHz: CHROMA_BANDWIDTH_MAX + 1.0,
      };
      const result = validateParameters(invalidParams);
      expect(result.success).toBe(false);
    }
  );
});

describe('Property 3: Missing Field Rejection', () => {
  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should reject objects missing lumaGainReduction',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const { lumaGainReduction, ...incomplete } = params;
      const result = validateParameters(incomplete);
      expect(result.success).toBe(false);
    }
  );

  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should reject objects missing dateStampText',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const { dateStampText, ...incomplete } = params;
      const result = validateParameters(incomplete);
      expect(result.success).toBe(false);
    }
  );
});

describe('Property 4: Type Violation Rejection', () => {
  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should reject parameters with wrong type for dateStampEnabled',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const invalidParams = {
        ...params,
        dateStampEnabled: 'true' as unknown as boolean,
      };
      const result = validateParameters(invalidParams);
      expect(result.success).toBe(false);
    }
  );

  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should reject parameters with non-integer headSwitchingNoiseHeight',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const invalidParams = {
        ...params,
        headSwitchingNoiseHeight: 25.5,
      };
      const result = validateParameters(invalidParams);
      expect(result.success).toBe(false);
    }
  );
});

describe('Property 5: Valid Parameter Round-Trip', () => {
  test.prop([tapeParametersArbitrary], { numRuns: 100 })(
    'should round-trip valid parameters through validation',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (params: any) => {
      const result = validateParameters(params);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(params);
      }
    }
  );
});
