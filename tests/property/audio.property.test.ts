import { describe, vi, beforeEach, afterEach } from 'vitest';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { AudioChain } from '@/audio/AudioChain';
import {
  LOW_PASS_CUTOFF_MIN,
  LOW_PASS_CUTOFF_MAX,
  WOW_FREQUENCY_MIN,
  WOW_FREQUENCY_MAX,
  WOW_FLUTTER_DEPTH_MIN,
  WOW_FLUTTER_DEPTH_MAX,
  TAPE_HISS_GAIN_MIN,
  TAPE_HISS_GAIN_MAX,
  SATURATION_MIN,
  SATURATION_MAX,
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
  WOW_AMPLITUDE_MIN,
  WOW_AMPLITUDE_MAX,
  DATE_STAMP_POSITION_X_MIN,
  DATE_STAMP_POSITION_X_MAX,
  DATE_STAMP_POSITION_Y_MIN,
  DATE_STAMP_POSITION_Y_MAX,
  DATE_STAMP_OPACITY_MIN,
  DATE_STAMP_OPACITY_MAX,
} from '@/core/parameters';
import type { TapeParameters } from '@/core/parameters';

// ─── Arbitrary ───────────────────────────────────────────────────────────────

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

// ─── Mock helpers (duplicated from unit test to keep test files self-contained) ─

function makeAudioParam() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
  };
}

function makeGainNode() {
  return { gain: makeAudioParam(), connect: vi.fn() };
}

function makeBiquadFilterNode() {
  return { type: 'lowpass', frequency: makeAudioParam(), Q: makeAudioParam(), connect: vi.fn() };
}

function makeDelayNode() {
  return { delayTime: makeAudioParam(), connect: vi.fn() };
}

function makeOscillatorNode() {
  return { type: 'sine' as OscillatorType, frequency: makeAudioParam(), connect: vi.fn(), start: vi.fn() };
}

function makeWaveShaperNode() {
  return { oversample: '4x' as OverSampleType, curve: null as Float32Array | null, connect: vi.fn() };
}

function makeBufferSourceNode() {
  const data = new Float32Array(88200);
  const buffer = {
    getChannelData: vi.fn(() => data),
    numberOfChannels: 1,
    length: 88200,
    sampleRate: 44100,
    duration: 2,
    copyFromChannel: vi.fn(),
    copyToChannel: vi.fn(),
  } as unknown as AudioBuffer;
  return { buffer, loop: false, connect: vi.fn(), start: vi.fn() };
}

function buildMocks() {
  const lfoGain = makeGainNode();
  const noiseGain = makeGainNode();
  const lowPassFilter = makeBiquadFilterNode();
  const delayNode = makeDelayNode();
  const lfo = makeOscillatorNode();
  const saturationNode = makeWaveShaperNode();
  const noiseSource = makeBufferSourceNode();
  const outputDestination = { stream: {} as MediaStream };
  const mediaElementSource = { connect: vi.fn() };
  let gainCallCount = 0;
  const gainNodes = [lfoGain, noiseGain];
  const ctx = {
    currentTime: 0,
    sampleRate: 44100,
    createMediaElementSource: vi.fn(() => mediaElementSource),
    createBiquadFilter: vi.fn(() => lowPassFilter),
    createDelay: vi.fn(() => delayNode),
    createOscillator: vi.fn(() => lfo),
    createGain: vi.fn(() => gainNodes[gainCallCount++] ?? makeGainNode()),
    createWaveShaper: vi.fn(() => saturationNode),
    createBuffer: vi.fn(() => noiseSource.buffer),
    createBufferSource: vi.fn(() => noiseSource),
    createMediaStreamDestination: vi.fn(() => outputDestination),
  } as unknown as AudioContext;
  return { ctx, lowPassFilter, lfo, lfoGain, noiseGain, saturationNode };
}

// ─── Property 7: Audio Node Configuration Correctness ────────────────────────

describe('Property 7: Audio Node Configuration Correctness', () => {
  let restoreGlobals: () => void;
  let mocks: ReturnType<typeof buildMocks>;

  beforeEach(() => {
    mocks = buildMocks();
    const mockCtx = mocks.ctx;
    function MockAudioContext() { return mockCtx; }
    vi.stubGlobal('AudioContext', MockAudioContext);
    restoreGlobals = () => vi.unstubAllGlobals();
  });

  afterEach(() => {
    restoreGlobals();
  });

  test.prop([validTapeParametersArbitrary], { numRuns: 100 })(
    'lowPassCutoffHz is applied to the filter node',
    (params) => {
      const video = document.createElement('video');
      const chain = AudioChain.create(video);
      mocks.lowPassFilter.frequency.setValueAtTime = vi.fn();
      chain.updateParameters(params);
      const mockFn = mocks.lowPassFilter.frequency.setValueAtTime as ReturnType<typeof vi.fn>;
      if (mockFn.mock.calls.length === 0) return false;
      const firstCall = mockFn.mock.calls[0] as unknown[];
      return firstCall[0] === params.lowPassCutoffHz;
    }
  );

  test.prop([validTapeParametersArbitrary], { numRuns: 100 })(
    'wowFrequencyHz is applied to the LFO oscillator',
    (params) => {
      const video = document.createElement('video');
      const chain = AudioChain.create(video);
      mocks.lfo.frequency.setValueAtTime = vi.fn();
      chain.updateParameters(params);
      const mockFn = mocks.lfo.frequency.setValueAtTime as ReturnType<typeof vi.fn>;
      if (mockFn.mock.calls.length === 0) return false;
      const firstCall = mockFn.mock.calls[0] as unknown[];
      return firstCall[0] === params.wowFrequencyHz;
    }
  );

  test.prop([validTapeParametersArbitrary], { numRuns: 100 })(
    'wowFlutterDepth controls LFO gain within valid range',
    (params) => {
      const video = document.createElement('video');
      const chain = AudioChain.create(video);
      mocks.lfoGain.gain.setValueAtTime = vi.fn();
      chain.updateParameters(params);
      const mockFn = mocks.lfoGain.gain.setValueAtTime as ReturnType<typeof vi.fn>;
      if (mockFn.mock.calls.length === 0) return false;
      const firstCall = mockFn.mock.calls[0] as unknown[];
      const deviation = firstCall[0] as number;
      // LFO deviation must be non-negative and at most half the max delay.
      return deviation >= 0 && deviation <= 0.01;
    }
  );

  test.prop([validTapeParametersArbitrary], { numRuns: 100 })(
    'tapeHissGainDb is converted to linear gain',
    (params) => {
      const video = document.createElement('video');
      const chain = AudioChain.create(video);
      mocks.noiseGain.gain.setValueAtTime = vi.fn();
      chain.updateParameters(params);
      const mockFn = mocks.noiseGain.gain.setValueAtTime as ReturnType<typeof vi.fn>;
      if (mockFn.mock.calls.length === 0) return false;
      const firstCall = mockFn.mock.calls[0] as unknown[];
      const linearGain = firstCall[0] as number;
      const expected = Math.pow(10, params.tapeHissGainDb / 20);
      return Math.abs(linearGain - expected) < 1e-10;
    }
  );

  test.prop([validTapeParametersArbitrary], { numRuns: 100 })(
    'saturationAmount produces a valid Float32Array curve',
    (params) => {
      const video = document.createElement('video');
      const chain = AudioChain.create(video);
      chain.updateParameters(params);
      const curve = mocks.saturationNode.curve;
      return (
        curve instanceof Float32Array &&
        curve.length === 256 &&
        isFinite(curve[0] ?? NaN) &&
        isFinite(curve[255] ?? NaN)
      );
    }
  );
});
