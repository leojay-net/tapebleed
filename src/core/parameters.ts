export interface TapeParameters {
  // Luma/Chroma Pass parameters
  lumaGainReduction: number;
  chromaBandwidthMHz: number;
  chromaBleedStrength: number;

  // Tracking Error Pass parameters
  trackingErrorStrength: number;
  trackingJitterHz: number;

  // Head Switching Pass parameters
  headSwitchingNoiseHeight: number;
  headSwitchingNoiseIntensity: number;

  // Dropout Pass parameters
  dropoutFrequency: number;
  dropoutSizePx: number;
  dropoutCount: number;

  // Jitter Pass parameters
  wowFrequencyHz: number;
  wowAmplitudePx: number;

  // Date Stamp Pass parameters
  dateStampEnabled: boolean;
  dateStampText: string;
  dateStampPositionX: number;
  dateStampPositionY: number;
  dateStampOpacity: number;

  // Audio parameters
  tapeHissGainDb: number;
  wowFlutterDepth: number;
  saturationAmount: number;
  lowPassCutoffHz: number;
}

// Range constants for Luma/Chroma Pass
export const LUMA_GAIN_MIN = 0.0;
export const LUMA_GAIN_MAX = 1.0;
export const CHROMA_BANDWIDTH_MIN = 0.5;
export const CHROMA_BANDWIDTH_MAX = 3.0;
export const CHROMA_BLEED_MIN = 0.0;
export const CHROMA_BLEED_MAX = 1.0;

// Range constants for Tracking Error Pass
export const TRACKING_ERROR_MIN = 0.0;
export const TRACKING_ERROR_MAX = 1.0;
export const TRACKING_JITTER_MIN = 0.0;
export const TRACKING_JITTER_MAX = 10.0;

// Range constants for Head Switching Pass
export const HEAD_SWITCHING_HEIGHT_MIN = 0;
export const HEAD_SWITCHING_HEIGHT_MAX = 50;
export const HEAD_SWITCHING_INTENSITY_MIN = 0.0;
export const HEAD_SWITCHING_INTENSITY_MAX = 1.0;

// Range constants for Dropout Pass
export const DROPOUT_FREQUENCY_MIN = 0.0;
export const DROPOUT_FREQUENCY_MAX = 1.0;
export const DROPOUT_SIZE_MIN = 1;
export const DROPOUT_SIZE_MAX = 100;
export const DROPOUT_COUNT_MIN = 0;
export const DROPOUT_COUNT_MAX = 50;

// Range constants for Jitter Pass
export const WOW_FREQUENCY_MIN = 0.0;
export const WOW_FREQUENCY_MAX = 5.0;
export const WOW_AMPLITUDE_MIN = 0.0;
export const WOW_AMPLITUDE_MAX = 20.0;

// Range constants for Date Stamp Pass
export const DATE_STAMP_POSITION_X_MIN = 0.0;
export const DATE_STAMP_POSITION_X_MAX = 1.0;
export const DATE_STAMP_POSITION_Y_MIN = 0.0;
export const DATE_STAMP_POSITION_Y_MAX = 1.0;
export const DATE_STAMP_OPACITY_MIN = 0.0;
export const DATE_STAMP_OPACITY_MAX = 1.0;
export const DATE_STAMP_TEXT_MAX_LENGTH = 20;

// Shader tuning constants for Luma/Chroma Pass
// Physical basis: VHS luma bandwidth ~3 MHz, chroma ~0.5 MHz.
// At maximum bandwidth (3.0 MHz) blur radius approaches 1 px; at minimum (0.5 MHz) it approaches 8 px.
export const CHROMA_MAX_BLUR_RADIUS = 28.0;
export const CHROMA_MIN_BLUR_RADIUS = 4.0;

// Shader tuning constants for Dropout Pass
// Physical basis: oxide-shedding dropout attenuates the RF carrier to ~30% of nominal,
// so the reconstructed luma/chroma signal is darkened by this factor.
export const DROPOUT_SIGNAL_LOSS_FACTOR = 0.3;

export const DATE_STAMP_WIDTH_FRACTION = 0.4;
export const DATE_STAMP_HEIGHT_FRACTION = 0.05;
export const RANDOM_SEED_RANGE = 1000;

// Range constants for Audio parameters
export const TAPE_HISS_GAIN_MIN = -60.0;
export const TAPE_HISS_GAIN_MAX = 0.0;
export const WOW_FLUTTER_DEPTH_MIN = 0.0;
export const WOW_FLUTTER_DEPTH_MAX = 1.0;
export const SATURATION_MIN = 0.0;
export const SATURATION_MAX = 1.0;
export const LOW_PASS_CUTOFF_MIN = 1000.0;
export const LOW_PASS_CUTOFF_MAX = 20000.0;

// Preset: Mint Condition (minimal degradation)
export const PRESET_MINT_CONDITION: TapeParameters = {
  lumaGainReduction: 0.1,
  chromaBandwidthMHz: 2.8,
  chromaBleedStrength: 0.05,
  trackingErrorStrength: 0.02,
  trackingJitterHz: 0.5,
  headSwitchingNoiseHeight: 2,
  headSwitchingNoiseIntensity: 0.1,
  dropoutFrequency: 0.01,
  dropoutSizePx: 5,
  dropoutCount: 2,
  wowFrequencyHz: 0.5,
  wowAmplitudePx: 1.0,
  dateStampEnabled: true,
  dateStampText: '1992-04-15 12:00PM',
  dateStampPositionX: 0.05,
  dateStampPositionY: 0.05,
  dateStampOpacity: 0.8,
  tapeHissGainDb: -50.0,
  wowFlutterDepth: 0.05,
  saturationAmount: 0.1,
  lowPassCutoffHz: 15000.0,
};

// Preset: Well Loved (moderate wear)
export const PRESET_WELL_LOVED: TapeParameters = {
  lumaGainReduction: 0.4,
  chromaBandwidthMHz: 1.5,
  chromaBleedStrength: 0.3,
  trackingErrorStrength: 0.3,
  trackingJitterHz: 2.0,
  headSwitchingNoiseHeight: 15,
  headSwitchingNoiseIntensity: 0.4,
  dropoutFrequency: 0.1,
  dropoutSizePx: 20,
  dropoutCount: 10,
  wowFrequencyHz: 1.5,
  wowAmplitudePx: 5.0,
  dateStampEnabled: true,
  dateStampText: '1995-08-23 7:30PM',
  dateStampPositionX: 0.05,
  dateStampPositionY: 0.05,
  dateStampOpacity: 0.6,
  tapeHissGainDb: -30.0,
  wowFlutterDepth: 0.3,
  saturationAmount: 0.4,
  lowPassCutoffHz: 8000.0,
};

// Preset: Cursed Tape (extreme degradation)
export const PRESET_CURSED_TAPE: TapeParameters = {
  lumaGainReduction: 0.8,
  chromaBandwidthMHz: 0.7,
  chromaBleedStrength: 0.8,
  trackingErrorStrength: 0.9,
  trackingJitterHz: 8.0,
  headSwitchingNoiseHeight: 40,
  headSwitchingNoiseIntensity: 0.9,
  dropoutFrequency: 0.5,
  dropoutSizePx: 80,
  dropoutCount: 40,
  wowFrequencyHz: 4.0,
  wowAmplitudePx: 15.0,
  dateStampEnabled: true,
  dateStampText: '1983-10-31 3:33AM',
  dateStampPositionX: 0.05,
  dateStampPositionY: 0.05,
  dateStampOpacity: 0.3,
  tapeHissGainDb: -15.0,
  wowFlutterDepth: 0.8,
  saturationAmount: 0.9,
  lowPassCutoffHz: 4000.0,
};

// Audio used in restore mode: the tape chain is present but contributes no hiss, flutter, saturation or band-limiting.
export const CLEAN_AUDIO_PARAMETERS: TapeParameters = {
  ...PRESET_MINT_CONDITION,
  tapeHissGainDb: TAPE_HISS_GAIN_MIN,
  wowFlutterDepth: WOW_FLUTTER_DEPTH_MIN,
  saturationAmount: SATURATION_MIN,
  lowPassCutoffHz: LOW_PASS_CUTOFF_MAX,
};
