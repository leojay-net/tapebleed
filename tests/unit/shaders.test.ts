import { describe, it, expect } from 'vitest';
import {
  LUMA_CHROMA_SHADER,
  TRACKING_ERROR_SHADER,
  HEAD_SWITCHING_SHADER,
  DROPOUT_SHADER,
  JITTER_SHADER,
  DATE_STAMP_SHADER,
  SHADER_UNIFORMS,
} from '../../src/rendering/shaders';

describe('Shader Sources', () => {
  it('should load luma-chroma shader source', () => {
    expect(LUMA_CHROMA_SHADER).toBeDefined();
    expect(typeof LUMA_CHROMA_SHADER).toBe('string');
    expect(LUMA_CHROMA_SHADER.length).toBeGreaterThan(0);
  });

  it('should load tracking-error shader source', () => {
    expect(TRACKING_ERROR_SHADER).toBeDefined();
    expect(typeof TRACKING_ERROR_SHADER).toBe('string');
    expect(TRACKING_ERROR_SHADER.length).toBeGreaterThan(0);
  });

  it('should load head-switching shader source', () => {
    expect(HEAD_SWITCHING_SHADER).toBeDefined();
    expect(typeof HEAD_SWITCHING_SHADER).toBe('string');
    expect(HEAD_SWITCHING_SHADER.length).toBeGreaterThan(0);
  });

  it('should load dropout shader source', () => {
    expect(DROPOUT_SHADER).toBeDefined();
    expect(typeof DROPOUT_SHADER).toBe('string');
    expect(DROPOUT_SHADER.length).toBeGreaterThan(0);
  });

  it('should load jitter shader source', () => {
    expect(JITTER_SHADER).toBeDefined();
    expect(typeof JITTER_SHADER).toBe('string');
    expect(JITTER_SHADER.length).toBeGreaterThan(0);
  });

  it('should load date-stamp shader source', () => {
    expect(DATE_STAMP_SHADER).toBeDefined();
    expect(typeof DATE_STAMP_SHADER).toBe('string');
    expect(DATE_STAMP_SHADER.length).toBeGreaterThan(0);
  });
});

describe('Shader Uniforms', () => {
  it('should define uniforms for luma-chroma pass', () => {
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toBeDefined();
    expect(Array.isArray(SHADER_UNIFORMS.LUMA_CHROMA)).toBe(true);
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_inputTexture');
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_lumaGainReduction');
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_chromaBandwidthMHz');
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_chromaBleedStrength');
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_chromaMaxBlurRadius');
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_chromaMinBlurRadius');
    expect(SHADER_UNIFORMS.LUMA_CHROMA).toContain('u_resolution');
  });

  it('should define uniforms for tracking-error pass', () => {
    expect(SHADER_UNIFORMS.TRACKING_ERROR).toBeDefined();
    expect(Array.isArray(SHADER_UNIFORMS.TRACKING_ERROR)).toBe(true);
    expect(SHADER_UNIFORMS.TRACKING_ERROR).toContain('u_inputTexture');
    expect(SHADER_UNIFORMS.TRACKING_ERROR).toContain('u_trackingErrorStrength');
    expect(SHADER_UNIFORMS.TRACKING_ERROR).toContain('u_trackingJitterHz');
    expect(SHADER_UNIFORMS.TRACKING_ERROR).toContain('u_time');
  });

  it('should define uniforms for head-switching pass', () => {
    expect(SHADER_UNIFORMS.HEAD_SWITCHING).toBeDefined();
    expect(Array.isArray(SHADER_UNIFORMS.HEAD_SWITCHING)).toBe(true);
    expect(SHADER_UNIFORMS.HEAD_SWITCHING).toContain('u_inputTexture');
    expect(SHADER_UNIFORMS.HEAD_SWITCHING).toContain('u_headSwitchingNoiseHeight');
    expect(SHADER_UNIFORMS.HEAD_SWITCHING).toContain('u_headSwitchingNoiseIntensity');
    expect(SHADER_UNIFORMS.HEAD_SWITCHING).toContain('u_resolution');
    expect(SHADER_UNIFORMS.HEAD_SWITCHING).toContain('u_time');
  });

  it('should define uniforms for dropout pass', () => {
    expect(SHADER_UNIFORMS.DROPOUT).toBeDefined();
    expect(Array.isArray(SHADER_UNIFORMS.DROPOUT)).toBe(true);
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_inputTexture');
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_dropoutFrequency');
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_dropoutSizePx');
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_dropoutCount');
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_dropoutSignalLossFactor');
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_resolution');
    expect(SHADER_UNIFORMS.DROPOUT).toContain('u_randomSeed');
  });

  it('should define uniforms for jitter pass', () => {
    expect(SHADER_UNIFORMS.JITTER).toBeDefined();
    expect(Array.isArray(SHADER_UNIFORMS.JITTER)).toBe(true);
    expect(SHADER_UNIFORMS.JITTER).toContain('u_inputTexture');
    expect(SHADER_UNIFORMS.JITTER).toContain('u_wowFrequencyHz');
    expect(SHADER_UNIFORMS.JITTER).toContain('u_wowAmplitudePx');
    expect(SHADER_UNIFORMS.JITTER).toContain('u_resolution');
    expect(SHADER_UNIFORMS.JITTER).toContain('u_time');
  });

  it('should define uniforms for date-stamp pass', () => {
    expect(SHADER_UNIFORMS.DATE_STAMP).toBeDefined();
    expect(Array.isArray(SHADER_UNIFORMS.DATE_STAMP)).toBe(true);
    expect(SHADER_UNIFORMS.DATE_STAMP).toContain('u_inputTexture');
    expect(SHADER_UNIFORMS.DATE_STAMP).toContain('u_fontTexture');
    expect(SHADER_UNIFORMS.DATE_STAMP).toContain('u_dateStampEnabled');
    expect(SHADER_UNIFORMS.DATE_STAMP).toContain('u_dateStampPosition');
    expect(SHADER_UNIFORMS.DATE_STAMP).toContain('u_dateStampOpacity');
    expect(SHADER_UNIFORMS.DATE_STAMP).toContain('u_dateStampSize');
  });

  it('should contain expected uniform declarations in shader sources', () => {
    expect(LUMA_CHROMA_SHADER).toContain('uniform sampler2D u_inputTexture');
    expect(LUMA_CHROMA_SHADER).toContain('uniform float u_lumaGainReduction');
    expect(LUMA_CHROMA_SHADER).toContain('uniform float u_chromaBandwidthMHz');
    expect(LUMA_CHROMA_SHADER).toContain('uniform float u_chromaBleedStrength');
    expect(LUMA_CHROMA_SHADER).toContain('uniform float u_chromaMaxBlurRadius');
    expect(LUMA_CHROMA_SHADER).toContain('uniform float u_chromaMinBlurRadius');

    expect(TRACKING_ERROR_SHADER).toContain('uniform sampler2D u_inputTexture');
    expect(TRACKING_ERROR_SHADER).toContain('uniform float u_trackingErrorStrength');
    expect(TRACKING_ERROR_SHADER).toContain('uniform float u_trackingJitterHz');

    expect(HEAD_SWITCHING_SHADER).toContain('uniform sampler2D u_inputTexture');
    expect(HEAD_SWITCHING_SHADER).toContain('uniform float u_headSwitchingNoiseHeight');
    expect(HEAD_SWITCHING_SHADER).toContain('uniform float u_headSwitchingNoiseIntensity');

    expect(DROPOUT_SHADER).toContain('uniform sampler2D u_inputTexture');
    expect(DROPOUT_SHADER).toContain('uniform float u_dropoutFrequency');
    expect(DROPOUT_SHADER).toContain('uniform float u_dropoutSizePx');
    expect(DROPOUT_SHADER).toContain('uniform int u_dropoutCount');
    expect(DROPOUT_SHADER).toContain('uniform float u_dropoutSignalLossFactor');

    expect(JITTER_SHADER).toContain('uniform sampler2D u_inputTexture');
    expect(JITTER_SHADER).toContain('uniform float u_wowFrequencyHz');
    expect(JITTER_SHADER).toContain('uniform float u_wowAmplitudePx');

    expect(DATE_STAMP_SHADER).toContain('uniform sampler2D u_inputTexture');
    expect(DATE_STAMP_SHADER).toContain('uniform sampler2D u_fontTexture');
    expect(DATE_STAMP_SHADER).toContain('uniform bool u_dateStampEnabled');
  });
});
