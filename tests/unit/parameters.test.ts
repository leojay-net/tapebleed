import { describe, it, expect } from 'vitest';
import {
  TapeParameters,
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
  PRESET_MINT_CONDITION,
  PRESET_WELL_LOVED,
  PRESET_CURSED_TAPE,
} from '@/core/parameters';

describe('TapeParameters', () => {
  it('should export TapeParameters interface correctly', () => {
    const testParams: TapeParameters = {
      lumaGainReduction: 0.5,
      chromaBandwidthMHz: 2.0,
      chromaBleedStrength: 0.5,
      trackingErrorStrength: 0.5,
      trackingJitterHz: 5.0,
      headSwitchingNoiseHeight: 25,
      headSwitchingNoiseIntensity: 0.5,
      dropoutFrequency: 0.5,
      dropoutSizePx: 50,
      dropoutCount: 25,
      wowFrequencyHz: 2.5,
      wowAmplitudePx: 10.0,
      dateStampEnabled: true,
      dateStampText: 'TEST',
      dateStampPositionX: 0.5,
      dateStampPositionY: 0.5,
      dateStampOpacity: 0.5,
      tapeHissGainDb: -30.0,
      wowFlutterDepth: 0.5,
      saturationAmount: 0.5,
      lowPassCutoffHz: 10000.0,
    };

    expect(testParams).toBeDefined();
    expect(testParams.lumaGainReduction).toBe(0.5);
  });

  it('should define all range constants with correct types', () => {
    expect(typeof LUMA_GAIN_MIN).toBe('number');
    expect(typeof LUMA_GAIN_MAX).toBe('number');
    expect(typeof CHROMA_BANDWIDTH_MIN).toBe('number');
    expect(typeof CHROMA_BANDWIDTH_MAX).toBe('number');
    expect(typeof CHROMA_BLEED_MIN).toBe('number');
    expect(typeof CHROMA_BLEED_MAX).toBe('number');
    expect(typeof TRACKING_ERROR_MIN).toBe('number');
    expect(typeof TRACKING_ERROR_MAX).toBe('number');
    expect(typeof TRACKING_JITTER_MIN).toBe('number');
    expect(typeof TRACKING_JITTER_MAX).toBe('number');
    expect(typeof HEAD_SWITCHING_HEIGHT_MIN).toBe('number');
    expect(typeof HEAD_SWITCHING_HEIGHT_MAX).toBe('number');
    expect(typeof HEAD_SWITCHING_INTENSITY_MIN).toBe('number');
    expect(typeof HEAD_SWITCHING_INTENSITY_MAX).toBe('number');
    expect(typeof DROPOUT_FREQUENCY_MIN).toBe('number');
    expect(typeof DROPOUT_FREQUENCY_MAX).toBe('number');
    expect(typeof DROPOUT_SIZE_MIN).toBe('number');
    expect(typeof DROPOUT_SIZE_MAX).toBe('number');
    expect(typeof DROPOUT_COUNT_MIN).toBe('number');
    expect(typeof DROPOUT_COUNT_MAX).toBe('number');
    expect(typeof WOW_FREQUENCY_MIN).toBe('number');
    expect(typeof WOW_FREQUENCY_MAX).toBe('number');
    expect(typeof WOW_AMPLITUDE_MIN).toBe('number');
    expect(typeof WOW_AMPLITUDE_MAX).toBe('number');
    expect(typeof DATE_STAMP_POSITION_X_MIN).toBe('number');
    expect(typeof DATE_STAMP_POSITION_X_MAX).toBe('number');
    expect(typeof DATE_STAMP_POSITION_Y_MIN).toBe('number');
    expect(typeof DATE_STAMP_POSITION_Y_MAX).toBe('number');
    expect(typeof DATE_STAMP_OPACITY_MIN).toBe('number');
    expect(typeof DATE_STAMP_OPACITY_MAX).toBe('number');
    expect(typeof DATE_STAMP_TEXT_MAX_LENGTH).toBe('number');
    expect(typeof TAPE_HISS_GAIN_MIN).toBe('number');
    expect(typeof TAPE_HISS_GAIN_MAX).toBe('number');
    expect(typeof WOW_FLUTTER_DEPTH_MIN).toBe('number');
    expect(typeof WOW_FLUTTER_DEPTH_MAX).toBe('number');
    expect(typeof SATURATION_MIN).toBe('number');
    expect(typeof SATURATION_MAX).toBe('number');
    expect(typeof LOW_PASS_CUTOFF_MIN).toBe('number');
    expect(typeof LOW_PASS_CUTOFF_MAX).toBe('number');

    // Verify min/max relationships
    expect(LUMA_GAIN_MIN).toBeLessThan(LUMA_GAIN_MAX);
    expect(CHROMA_BANDWIDTH_MIN).toBeLessThan(CHROMA_BANDWIDTH_MAX);
  });

  it('should export PRESET_MINT_CONDITION with all required fields', () => {
    expect(PRESET_MINT_CONDITION).toBeDefined();
    expect(PRESET_MINT_CONDITION.lumaGainReduction).toBeDefined();
    expect(PRESET_MINT_CONDITION.chromaBandwidthMHz).toBeDefined();
    expect(PRESET_MINT_CONDITION.chromaBleedStrength).toBeDefined();
    expect(PRESET_MINT_CONDITION.trackingErrorStrength).toBeDefined();
    expect(PRESET_MINT_CONDITION.trackingJitterHz).toBeDefined();
    expect(PRESET_MINT_CONDITION.headSwitchingNoiseHeight).toBeDefined();
    expect(PRESET_MINT_CONDITION.headSwitchingNoiseIntensity).toBeDefined();
    expect(PRESET_MINT_CONDITION.dropoutFrequency).toBeDefined();
    expect(PRESET_MINT_CONDITION.dropoutSizePx).toBeDefined();
    expect(PRESET_MINT_CONDITION.dropoutCount).toBeDefined();
    expect(PRESET_MINT_CONDITION.wowFrequencyHz).toBeDefined();
    expect(PRESET_MINT_CONDITION.wowAmplitudePx).toBeDefined();
    expect(PRESET_MINT_CONDITION.dateStampEnabled).toBeDefined();
    expect(PRESET_MINT_CONDITION.dateStampText).toBeDefined();
    expect(PRESET_MINT_CONDITION.dateStampPositionX).toBeDefined();
    expect(PRESET_MINT_CONDITION.dateStampPositionY).toBeDefined();
    expect(PRESET_MINT_CONDITION.dateStampOpacity).toBeDefined();
    expect(PRESET_MINT_CONDITION.tapeHissGainDb).toBeDefined();
    expect(PRESET_MINT_CONDITION.wowFlutterDepth).toBeDefined();
    expect(PRESET_MINT_CONDITION.saturationAmount).toBeDefined();
    expect(PRESET_MINT_CONDITION.lowPassCutoffHz).toBeDefined();
  });

  it('should export PRESET_WELL_LOVED with all required fields', () => {
    expect(PRESET_WELL_LOVED).toBeDefined();
    expect(PRESET_WELL_LOVED.lumaGainReduction).toBeDefined();
    expect(PRESET_WELL_LOVED.chromaBandwidthMHz).toBeDefined();
    expect(PRESET_WELL_LOVED.chromaBleedStrength).toBeDefined();
    expect(PRESET_WELL_LOVED.trackingErrorStrength).toBeDefined();
    expect(PRESET_WELL_LOVED.trackingJitterHz).toBeDefined();
    expect(PRESET_WELL_LOVED.headSwitchingNoiseHeight).toBeDefined();
    expect(PRESET_WELL_LOVED.headSwitchingNoiseIntensity).toBeDefined();
    expect(PRESET_WELL_LOVED.dropoutFrequency).toBeDefined();
    expect(PRESET_WELL_LOVED.dropoutSizePx).toBeDefined();
    expect(PRESET_WELL_LOVED.dropoutCount).toBeDefined();
    expect(PRESET_WELL_LOVED.wowFrequencyHz).toBeDefined();
    expect(PRESET_WELL_LOVED.wowAmplitudePx).toBeDefined();
    expect(PRESET_WELL_LOVED.dateStampEnabled).toBeDefined();
    expect(PRESET_WELL_LOVED.dateStampText).toBeDefined();
    expect(PRESET_WELL_LOVED.dateStampPositionX).toBeDefined();
    expect(PRESET_WELL_LOVED.dateStampPositionY).toBeDefined();
    expect(PRESET_WELL_LOVED.dateStampOpacity).toBeDefined();
    expect(PRESET_WELL_LOVED.tapeHissGainDb).toBeDefined();
    expect(PRESET_WELL_LOVED.wowFlutterDepth).toBeDefined();
    expect(PRESET_WELL_LOVED.saturationAmount).toBeDefined();
    expect(PRESET_WELL_LOVED.lowPassCutoffHz).toBeDefined();
  });

  it('should export PRESET_CURSED_TAPE with all required fields', () => {
    expect(PRESET_CURSED_TAPE).toBeDefined();
    expect(PRESET_CURSED_TAPE.lumaGainReduction).toBeDefined();
    expect(PRESET_CURSED_TAPE.chromaBandwidthMHz).toBeDefined();
    expect(PRESET_CURSED_TAPE.chromaBleedStrength).toBeDefined();
    expect(PRESET_CURSED_TAPE.trackingErrorStrength).toBeDefined();
    expect(PRESET_CURSED_TAPE.trackingJitterHz).toBeDefined();
    expect(PRESET_CURSED_TAPE.headSwitchingNoiseHeight).toBeDefined();
    expect(PRESET_CURSED_TAPE.headSwitchingNoiseIntensity).toBeDefined();
    expect(PRESET_CURSED_TAPE.dropoutFrequency).toBeDefined();
    expect(PRESET_CURSED_TAPE.dropoutSizePx).toBeDefined();
    expect(PRESET_CURSED_TAPE.dropoutCount).toBeDefined();
    expect(PRESET_CURSED_TAPE.wowFrequencyHz).toBeDefined();
    expect(PRESET_CURSED_TAPE.wowAmplitudePx).toBeDefined();
    expect(PRESET_CURSED_TAPE.dateStampEnabled).toBeDefined();
    expect(PRESET_CURSED_TAPE.dateStampText).toBeDefined();
    expect(PRESET_CURSED_TAPE.dateStampPositionX).toBeDefined();
    expect(PRESET_CURSED_TAPE.dateStampPositionY).toBeDefined();
    expect(PRESET_CURSED_TAPE.dateStampOpacity).toBeDefined();
    expect(PRESET_CURSED_TAPE.tapeHissGainDb).toBeDefined();
    expect(PRESET_CURSED_TAPE.wowFlutterDepth).toBeDefined();
    expect(PRESET_CURSED_TAPE.saturationAmount).toBeDefined();
    expect(PRESET_CURSED_TAPE.lowPassCutoffHz).toBeDefined();
  });
});
