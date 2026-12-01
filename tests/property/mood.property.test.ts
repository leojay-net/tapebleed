import { describe, vi, afterEach } from 'vitest';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { parseAndValidateContent } from '../../api/mood';
import {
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
  TAPE_HISS_GAIN_MIN,
  TAPE_HISS_GAIN_MAX,
  WOW_FLUTTER_DEPTH_MIN,
  WOW_FLUTTER_DEPTH_MAX,
  SATURATION_MIN,
  SATURATION_MAX,
  LOW_PASS_CUTOFF_MIN,
  LOW_PASS_CUTOFF_MAX,
} from '@/core/parameters';
import type { TapeParameters } from '@/core/parameters';

// ─── Arbitrary: valid TapeParameters JSON string ─────────────────────────────

const validTapeParametersArbitrary = fc.record<TapeParameters>({
  lumaGainReduction: fc.float({ min: LUMA_GAIN_MIN, max: LUMA_GAIN_MAX, noNaN: true }),
  chromaBandwidthMHz: fc.float({ min: CHROMA_BANDWIDTH_MIN, max: CHROMA_BANDWIDTH_MAX, noNaN: true }),
  chromaBleedStrength: fc.float({ min: CHROMA_BLEED_MIN, max: CHROMA_BLEED_MAX, noNaN: true }),
  trackingErrorStrength: fc.float({ min: TRACKING_ERROR_MIN, max: TRACKING_ERROR_MAX, noNaN: true }),
  trackingJitterHz: fc.float({ min: TRACKING_JITTER_MIN, max: TRACKING_JITTER_MAX, noNaN: true }),
  headSwitchingNoiseHeight: fc.integer({ min: HEAD_SWITCHING_HEIGHT_MIN, max: HEAD_SWITCHING_HEIGHT_MAX }),
  headSwitchingNoiseIntensity: fc.float({ min: HEAD_SWITCHING_INTENSITY_MIN, max: HEAD_SWITCHING_INTENSITY_MAX, noNaN: true }),
  dropoutFrequency: fc.float({ min: DROPOUT_FREQUENCY_MIN, max: DROPOUT_FREQUENCY_MAX, noNaN: true }),
  dropoutSizePx: fc.integer({ min: DROPOUT_SIZE_MIN, max: DROPOUT_SIZE_MAX }),
  dropoutCount: fc.integer({ min: DROPOUT_COUNT_MIN, max: DROPOUT_COUNT_MAX }),
  wowFrequencyHz: fc.float({ min: WOW_FREQUENCY_MIN, max: WOW_FREQUENCY_MAX, noNaN: true }),
  wowAmplitudePx: fc.float({ min: WOW_AMPLITUDE_MIN, max: WOW_AMPLITUDE_MAX, noNaN: true }),
  dateStampEnabled: fc.boolean(),
  dateStampText: fc.string({ maxLength: 20 }),
  dateStampPositionX: fc.float({ min: DATE_STAMP_POSITION_X_MIN, max: DATE_STAMP_POSITION_X_MAX, noNaN: true }),
  dateStampPositionY: fc.float({ min: DATE_STAMP_POSITION_Y_MIN, max: DATE_STAMP_POSITION_Y_MAX, noNaN: true }),
  dateStampOpacity: fc.float({ min: DATE_STAMP_OPACITY_MIN, max: DATE_STAMP_OPACITY_MAX, noNaN: true }),
  tapeHissGainDb: fc.float({ min: TAPE_HISS_GAIN_MIN, max: TAPE_HISS_GAIN_MAX, noNaN: true }),
  wowFlutterDepth: fc.float({ min: WOW_FLUTTER_DEPTH_MIN, max: WOW_FLUTTER_DEPTH_MAX, noNaN: true }),
  saturationAmount: fc.float({ min: SATURATION_MIN, max: SATURATION_MAX, noNaN: true }),
  lowPassCutoffHz: fc.float({ min: LOW_PASS_CUTOFF_MIN, max: LOW_PASS_CUTOFF_MAX, noNaN: true }),
});

// ─── Property 8: Mood Response Validation Handling ───────────────────────────

describe('Property 8: Mood Response Validation Handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test.prop([validTapeParametersArbitrary], { numRuns: 100 })(
    'valid JSON parameter objects are accepted and returned successfully',
    (params) => {
      const content = JSON.stringify(params);
      const result = parseAndValidateContent(content);
      return 'success' in result && result.success === true;
    }
  );

  test.prop([fc.string({ minLength: 1 }).filter((s) => {
    try { JSON.parse(s); return false; } catch { return true; }
  })], { numRuns: 100 })(
    'non-JSON content returns MALFORMED_RESPONSE',
    (content) => {
      const result = parseAndValidateContent(content);
      return 'error' in result && result.error === 'MALFORMED_RESPONSE';
    }
  );

  test.prop([
    fc.record({
      // Deliberately out-of-range value for lumaGainReduction
      lumaGainReduction: fc.float({ min: Math.fround(1.001), max: Math.fround(100), noNaN: true }),
    }).chain((partial) =>
      validTapeParametersArbitrary.map((full) => ({ ...full, ...partial }))
    ),
  ], { numRuns: 100 })(
    'invalid parameter objects (out-of-range) fail validation',
    (params) => {
      const content = JSON.stringify(params);
      const result = parseAndValidateContent(content);
      return 'error' in result || ('success' in result && !result.success);
    }
  );

  test.prop([
    fc.record({
      // Wrong type: lumaGainReduction is a string
      lumaGainReduction: fc.string(),
    }),
  ], { numRuns: 100 })(
    'objects with wrong field types fail validation',
    (partial) => {
      const content = JSON.stringify(partial);
      const result = parseAndValidateContent(content);
      // Will fail either as MALFORMED_RESPONSE (not JSON parseable) or as validation failure
      return 'error' in result || ('success' in result && !result.success);
    }
  );
});
