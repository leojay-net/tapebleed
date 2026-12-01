import { z } from 'zod';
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
  DATE_STAMP_TEXT_MAX_LENGTH,
  TAPE_HISS_GAIN_MIN,
  TAPE_HISS_GAIN_MAX,
  WOW_FLUTTER_DEPTH_MIN,
  WOW_FLUTTER_DEPTH_MAX,
  SATURATION_MIN,
  SATURATION_MAX,
  LOW_PASS_CUTOFF_MIN,
  LOW_PASS_CUTOFF_MAX,
  TapeParameters,
} from './parameters.js';

export const TapeParametersSchema = z.object({
  // Luma/Chroma Pass parameters
  lumaGainReduction: z.number().min(LUMA_GAIN_MIN).max(LUMA_GAIN_MAX),
  chromaBandwidthMHz: z.number().min(CHROMA_BANDWIDTH_MIN).max(CHROMA_BANDWIDTH_MAX),
  chromaBleedStrength: z.number().min(CHROMA_BLEED_MIN).max(CHROMA_BLEED_MAX),

  // Tracking Error Pass parameters
  trackingErrorStrength: z.number().min(TRACKING_ERROR_MIN).max(TRACKING_ERROR_MAX),
  trackingJitterHz: z.number().min(TRACKING_JITTER_MIN).max(TRACKING_JITTER_MAX),

  // Head Switching Pass parameters
  headSwitchingNoiseHeight: z.number().int().min(HEAD_SWITCHING_HEIGHT_MIN).max(HEAD_SWITCHING_HEIGHT_MAX),
  headSwitchingNoiseIntensity: z.number().min(HEAD_SWITCHING_INTENSITY_MIN).max(HEAD_SWITCHING_INTENSITY_MAX),

  // Dropout Pass parameters
  dropoutFrequency: z.number().min(DROPOUT_FREQUENCY_MIN).max(DROPOUT_FREQUENCY_MAX),
  dropoutSizePx: z.number().int().min(DROPOUT_SIZE_MIN).max(DROPOUT_SIZE_MAX),
  dropoutCount: z.number().int().min(DROPOUT_COUNT_MIN).max(DROPOUT_COUNT_MAX),

  // Jitter Pass parameters
  wowFrequencyHz: z.number().min(WOW_FREQUENCY_MIN).max(WOW_FREQUENCY_MAX),
  wowAmplitudePx: z.number().min(WOW_AMPLITUDE_MIN).max(WOW_AMPLITUDE_MAX),

  // Date Stamp Pass parameters
  dateStampEnabled: z.boolean(),
  dateStampText: z.string().max(DATE_STAMP_TEXT_MAX_LENGTH),
  dateStampPositionX: z.number().min(DATE_STAMP_POSITION_X_MIN).max(DATE_STAMP_POSITION_X_MAX),
  dateStampPositionY: z.number().min(DATE_STAMP_POSITION_Y_MIN).max(DATE_STAMP_POSITION_Y_MAX),
  dateStampOpacity: z.number().min(DATE_STAMP_OPACITY_MIN).max(DATE_STAMP_OPACITY_MAX),

  // Audio parameters
  tapeHissGainDb: z.number().min(TAPE_HISS_GAIN_MIN).max(TAPE_HISS_GAIN_MAX),
  wowFlutterDepth: z.number().min(WOW_FLUTTER_DEPTH_MIN).max(WOW_FLUTTER_DEPTH_MAX),
  saturationAmount: z.number().min(SATURATION_MIN).max(SATURATION_MAX),
  lowPassCutoffHz: z.number().min(LOW_PASS_CUTOFF_MIN).max(LOW_PASS_CUTOFF_MAX),
});

export type ValidationSuccess = {
  success: true;
  data: TapeParameters;
};

export type ValidationFailure = {
  success: false;
  errors: Array<{
    path: string[];
    message: string;
  }>;
};

export type ValidationResult = ValidationSuccess | ValidationFailure;

export function validateParameters(input: unknown): ValidationResult {
  const result = TapeParametersSchema.safeParse(input);

  if (result.success) {
    return {
      success: true,
      data: result.data,
    };
  }

  return {
    success: false,
    errors: result.error.issues.map((issue) => ({
      path: issue.path.map(String),
      message: issue.message,
    })),
  };
}
