import lumaChromaShader from './luma-chroma.frag.glsl?raw';
import trackingErrorShader from './tracking-error.frag.glsl?raw';
import headSwitchingShader from './head-switching.frag.glsl?raw';
import dropoutShader from './dropout.frag.glsl?raw';
import jitterShader from './jitter.frag.glsl?raw';
import dateStampShader from './date-stamp.frag.glsl?raw';
import restoreRepairShader from './restore-repair.frag.glsl?raw';
import restoreDenoiseShader from './restore-denoise.frag.glsl?raw';
import restoreEnhanceShader from './restore-enhance.frag.glsl?raw';

export const LUMA_CHROMA_SHADER = lumaChromaShader;
export const TRACKING_ERROR_SHADER = trackingErrorShader;
export const HEAD_SWITCHING_SHADER = headSwitchingShader;
export const DROPOUT_SHADER = dropoutShader;
export const JITTER_SHADER = jitterShader;
export const DATE_STAMP_SHADER = dateStampShader;
export const RESTORE_REPAIR_SHADER = restoreRepairShader;
export const RESTORE_DENOISE_SHADER = restoreDenoiseShader;
export const RESTORE_ENHANCE_SHADER = restoreEnhanceShader;

export const RESTORE_SHADER_UNIFORMS = {
  REPAIR: ['u_inputTexture', 'u_texelSize', 'u_cropFraction', 'u_dropoutRepair', 'u_channelGain', 'u_blackPoint', 'u_whitePoint'],
  DENOISE: ['u_inputTexture', 'u_historyTexture', 'u_texelSize', 'u_noiseReduction', 'u_hasHistory'],
  ENHANCE: ['u_inputTexture', 'u_originalTexture', 'u_comparePosition', 'u_cropFraction', 'u_texelSize', 'u_sharpness', 'u_chromaShiftTexels'],
} as const;

export const SHADER_UNIFORMS = {
  LUMA_CHROMA: [
    'u_inputTexture',
    'u_lumaGainReduction',
    'u_chromaBandwidthMHz',
    'u_chromaBleedStrength',
    'u_chromaMaxBlurRadius',
    'u_chromaMinBlurRadius',
    'u_resolution',
  ],
  TRACKING_ERROR: [
    'u_inputTexture',
    'u_trackingErrorStrength',
    'u_trackingJitterHz',
    'u_time',
  ],
  HEAD_SWITCHING: [
    'u_inputTexture',
    'u_headSwitchingNoiseHeight',
    'u_headSwitchingNoiseIntensity',
    'u_resolution',
    'u_time',
  ],
  DROPOUT: [
    'u_inputTexture',
    'u_dropoutFrequency',
    'u_dropoutSizePx',
    'u_dropoutCount',
    'u_dropoutSignalLossFactor',
    'u_resolution',
    'u_randomSeed',
  ],
  JITTER: [
    'u_inputTexture',
    'u_wowFrequencyHz',
    'u_wowAmplitudePx',
    'u_resolution',
    'u_time',
  ],
  DATE_STAMP: [
    'u_inputTexture',
    'u_fontTexture',
    'u_dateStampEnabled',
    'u_dateStampPosition',
    'u_dateStampOpacity',
    'u_dateStampSize',
  ],
} as const;
