import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AudioChain } from '@/audio/AudioChain';
import { PRESET_MINT_CONDITION, PRESET_WELL_LOVED, PRESET_CURSED_TAPE } from '@/core/parameters';

// ─── Minimal Web Audio API mock ─────────────────────────────────────────────

function makeAudioParam() {
  const calls: Array<[string, ...unknown[]]> = [];
  return {
    value: 0,
    setValueAtTime: vi.fn((value: number, time: number) => {
      calls.push(['setValueAtTime', value, time]);
    }),
    _calls: calls,
  };
}

function makeGainNode() {
  return { gain: makeAudioParam(), connect: vi.fn() };
}

function makeBiquadFilterNode() {
  return {
    type: 'lowpass',
    frequency: makeAudioParam(),
    Q: makeAudioParam(),
    connect: vi.fn(),
  };
}

function makeDelayNode() {
  return { delayTime: makeAudioParam(), connect: vi.fn() };
}

function makeOscillatorNode() {
  return {
    type: 'sine' as OscillatorType,
    frequency: makeAudioParam(),
    connect: vi.fn(),
    start: vi.fn(),
  };
}

function makeWaveShaperNode() {
  return {
    oversample: '4x' as OverSampleType,
    curve: null as Float32Array | null,
    connect: vi.fn(),
  };
}

function makeBufferSourceNode(buffer: AudioBuffer) {
  return {
    buffer,
    loop: false,
    connect: vi.fn(),
    start: vi.fn(),
  };
}

function makeMediaStreamDestination() {
  return { stream: { id: 'mock-stream' } as unknown as MediaStream };
}

function makeAudioBuffer() {
  const data = new Float32Array(88200);
  return {
    getChannelData: vi.fn(() => data),
    numberOfChannels: 1,
    length: 88200,
    sampleRate: 44100,
    duration: 2,
    copyFromChannel: vi.fn(),
    copyToChannel: vi.fn(),
  } as unknown as AudioBuffer;
}

function makeMediaElementSource() {
  return { connect: vi.fn() };
}

function buildMockAudioContext() {
  const fakeBuffer = makeAudioBuffer();
  const lfoGain = makeGainNode();
  const noiseGain = makeGainNode();
  const lowPassFilter = makeBiquadFilterNode();
  const delayNode = makeDelayNode();
  const lfo = makeOscillatorNode();
  const saturationNode = makeWaveShaperNode();
  const noiseSource = makeBufferSourceNode(fakeBuffer);
  const outputDestination = makeMediaStreamDestination();
  const mediaElementSource = makeMediaElementSource();

  // createGain is called twice: first for lfoGain, then for noiseGain.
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
    createBuffer: vi.fn(() => fakeBuffer),
    createBufferSource: vi.fn(() => noiseSource),
    createMediaStreamDestination: vi.fn(() => outputDestination),
  } as unknown as AudioContext;

  return {
    ctx,
    lowPassFilter,
    delayNode,
    lfo,
    lfoGain,
    saturationNode,
    noiseSource,
    noiseGain,
    outputDestination,
    mediaElementSource,
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('AudioChain.create node graph', () => {
  let restoreAudioContext: () => void;
  let mocks: ReturnType<typeof buildMockAudioContext>;

  beforeEach(() => {
    mocks = buildMockAudioContext();
    // vi.fn wraps the factory so `new AudioContext()` returns mocks.ctx.
    const mockCtx = mocks.ctx;
    function MockAudioContext() { return mockCtx; }
    vi.stubGlobal('AudioContext', MockAudioContext);
    restoreAudioContext = () => vi.unstubAllGlobals();
  });

  afterEach(() => {
    restoreAudioContext();
  });

  it('creates a MediaElementAudioSourceNode from the video element', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createMediaElementSource).toHaveBeenCalledWith(video);
  });

  it('creates a lowpass BiquadFilterNode', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createBiquadFilter).toHaveBeenCalled();
    expect(mocks.lowPassFilter.type).toBe('lowpass');
  });

  it('creates a DelayNode for wow/flutter', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createDelay).toHaveBeenCalled();
  });

  it('creates an OscillatorNode (LFO) and starts it', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createOscillator).toHaveBeenCalled();
    expect(mocks.lfo.start).toHaveBeenCalled();
  });

  it('creates a WaveShaperNode for saturation', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createWaveShaper).toHaveBeenCalled();
  });

  it('creates a looped AudioBufferSourceNode for noise', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createBufferSource).toHaveBeenCalled();
    expect(mocks.noiseSource.loop).toBe(true);
    expect(mocks.noiseSource.start).toHaveBeenCalled();
  });

  it('creates a MediaStreamAudioDestinationNode for output', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.ctx.createMediaStreamDestination).toHaveBeenCalled();
  });

  it('connects source → lowpass → delay → saturation → output', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.mediaElementSource.connect).toHaveBeenCalledWith(mocks.lowPassFilter);
    expect(mocks.lowPassFilter.connect).toHaveBeenCalledWith(mocks.delayNode);
    expect(mocks.delayNode.connect).toHaveBeenCalledWith(mocks.saturationNode);
    expect(mocks.saturationNode.connect).toHaveBeenCalledWith(mocks.outputDestination);
  });

  it('connects noise → gain → output', () => {
    const video = document.createElement('video');
    AudioChain.create(video);
    expect(mocks.noiseSource.connect).toHaveBeenCalledWith(mocks.noiseGain);
    expect(mocks.noiseGain.connect).toHaveBeenCalledWith(mocks.outputDestination);
  });
});

describe('AudioChain.updateParameters', () => {
  let restoreAudioContext: () => void;
  let mocks: ReturnType<typeof buildMockAudioContext>;

  beforeEach(() => {
    mocks = buildMockAudioContext();
    const mockCtx = mocks.ctx;
    function MockAudioContext() { return mockCtx; }
    vi.stubGlobal('AudioContext', MockAudioContext);
    restoreAudioContext = () => vi.unstubAllGlobals();
  });

  afterEach(() => {
    restoreAudioContext();
  });

  it('sets lowpass cutoff from lowPassCutoffHz', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    chain.updateParameters(PRESET_WELL_LOVED);
    expect(mocks.lowPassFilter.frequency.setValueAtTime).toHaveBeenCalledWith(
      PRESET_WELL_LOVED.lowPassCutoffHz,
      0
    );
  });

  it('sets LFO frequency from wowFrequencyHz', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    chain.updateParameters(PRESET_WELL_LOVED);
    expect(mocks.lfo.frequency.setValueAtTime).toHaveBeenCalledWith(
      PRESET_WELL_LOVED.wowFrequencyHz,
      0
    );
  });

  it('sets LFO gain from wowFlutterDepth', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    chain.updateParameters(PRESET_MINT_CONDITION);
    // wowFlutterDepth=0.05, MAX_DELAY=0.02 → deviation = 0.05*0.02/2 = 0.0005
    const expectedDeviation = (PRESET_MINT_CONDITION.wowFlutterDepth * 0.02) / 2;
    const mockFn = mocks.lfoGain.gain.setValueAtTime as ReturnType<typeof vi.fn>;
    const firstCall = mockFn.mock.calls[0] as unknown[] | undefined;
    expect(firstCall).toBeDefined();
    expect((firstCall as unknown[])[0]).toBeCloseTo(expectedDeviation, 10);
  });

  it('sets noise gain from tapeHissGainDb (dB to linear)', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    chain.updateParameters(PRESET_CURSED_TAPE);
    const expectedLinear = Math.pow(10, PRESET_CURSED_TAPE.tapeHissGainDb / 20);
    expect(mocks.noiseGain.gain.setValueAtTime).toHaveBeenCalledWith(expectedLinear, 0);
  });

  it('regenerates saturation curve from saturationAmount', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    chain.updateParameters(PRESET_CURSED_TAPE);
    expect(mocks.saturationNode.curve).toBeInstanceOf(Float32Array);
    expect((mocks.saturationNode.curve as Float32Array).length).toBe(256);
  });

  it('saturation curve is identity-like at amount=0', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    chain.updateParameters({ ...PRESET_MINT_CONDITION, saturationAmount: 0 });
    const curve = mocks.saturationNode.curve as Float32Array;
    const first = curve[0] ?? NaN;
    const last = curve[curve.length - 1] ?? NaN;
    // At amount=0 the curve is a pure linear ramp; it must be antisymmetric.
    expect(first).toBeCloseTo(-last, 5);
    // Last value should be close to +1.
    expect(last).toBeCloseTo(1, 5);
  });
});

describe('AudioChain.getOutputStream', () => {
  let restoreAudioContext: () => void;
  let mocks: ReturnType<typeof buildMockAudioContext>;

  beforeEach(() => {
    mocks = buildMockAudioContext();
    const mockCtx = mocks.ctx;
    function MockAudioContext() { return mockCtx; }
    vi.stubGlobal('AudioContext', MockAudioContext);
    restoreAudioContext = () => vi.unstubAllGlobals();
  });

  afterEach(() => {
    restoreAudioContext();
  });

  it('returns the MediaStream from the output destination', () => {
    const video = document.createElement('video');
    const chain = AudioChain.create(video);
    const stream = chain.getOutputStream();
    expect(stream).toBe(mocks.outputDestination.stream);
  });
});
