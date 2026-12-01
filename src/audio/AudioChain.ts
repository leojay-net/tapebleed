import type { TapeParameters } from '../core/parameters';

// Number of samples used to build the saturation curve. Odd number centres the midpoint.
const SATURATION_CURVE_LENGTH = 256;

// Pink noise approximation: 3 Voss–McCartney octave summation passes.
// More passes give a closer 1/f spectrum but are more expensive to generate.
const PINK_NOISE_OCTAVES = 3;

// LFO wave shape for wow/flutter: oscillator type fixed to sine.
const WOW_LFO_TYPE: OscillatorType = 'sine';

// Maximum delay in seconds for the wow/flutter modulated delay line.
// 20 ms gives ±10 ms of pitch-shifting range, well above tape spec.
const WOW_MAX_DELAY_SECONDS = 0.02;

// Butterworth Q value for a critically-damped single-pole lowpass (Butterworth Q ≈ 0.7071).
const LOWPASS_Q = 0.7071;

function buildSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(SATURATION_CURVE_LENGTH) as Float32Array<ArrayBuffer>;
  const half = (SATURATION_CURVE_LENGTH - 1) / 2;
  for (let i = 0; i < SATURATION_CURVE_LENGTH; i++) {
    const x = (i - half) / half;
    // Linear blend between identity and tanh; amount=0 → passthrough, amount=1 → full tanh.
    curve[i] = (1 - amount) * x + amount * Math.tanh(x * 3);
  }
  return curve;
}

function buildPinkNoiseBuffer(context: AudioContext): AudioBuffer {
  const sampleRate = context.sampleRate;
  const durationSeconds = 2;
  const frameCount = sampleRate * durationSeconds;
  const buffer = context.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);

  // Voss–McCartney approximation: sum scaled white-noise octaves.
  const octaveValues = new Float32Array(PINK_NOISE_OCTAVES);
  for (let i = 0; i < frameCount; i++) {
    for (let oct = 0; oct < PINK_NOISE_OCTAVES; oct++) {
      // Update octave value every 2^oct samples.
      if (i % (1 << oct) === 0) {
        octaveValues[oct] = Math.random() * 2 - 1;
      }
    }
    let sample = 0;
    for (let oct = 0; oct < PINK_NOISE_OCTAVES; oct++) {
      sample += octaveValues[oct] ?? 0;
    }
    data[i] = sample / PINK_NOISE_OCTAVES;
  }

  return buffer;
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

export class AudioChain {
  private context: AudioContext;
  private lowPassFilter: BiquadFilterNode;
  private lfo: OscillatorNode;
  private lfoGain: GainNode;
  private saturationNode: WaveShaperNode;
  private noiseGain: GainNode;
  private outputDestination: MediaStreamAudioDestinationNode;

  private constructor(
    context: AudioContext,
    lowPassFilter: BiquadFilterNode,
    lfo: OscillatorNode,
    lfoGain: GainNode,
    saturationNode: WaveShaperNode,
    noiseGain: GainNode,
    outputDestination: MediaStreamAudioDestinationNode
  ) {
    this.context = context;
    this.lowPassFilter = lowPassFilter;
    this.lfo = lfo;
    this.lfoGain = lfoGain;
    this.saturationNode = saturationNode;
    this.noiseGain = noiseGain;
    this.outputDestination = outputDestination;
  }

  static create(videoElement: HTMLVideoElement): AudioChain {
    const context = new AudioContext();

    const source = context.createMediaElementSource(videoElement);

    // Tape bandwidth limiter: lowpass at the cutoff frequency.
    const lowPassFilter = context.createBiquadFilter();
    lowPassFilter.type = 'lowpass';
    lowPassFilter.Q.value = LOWPASS_Q;

    // Wow and flutter: a delay line modulated by a low-frequency oscillator.
    const delayNode = context.createDelay(WOW_MAX_DELAY_SECONDS);
    const lfo = context.createOscillator();
    lfo.type = WOW_LFO_TYPE;
    const lfoGain = context.createGain();
    lfo.connect(lfoGain);
    lfoGain.connect(delayNode.delayTime);
    lfo.start();

    // Tape saturation: soft-knee tanh waveshaper.
    const saturationNode = context.createWaveShaper();
    saturationNode.oversample = '4x';

    // Pink noise generator: looped buffer source → gain → output.
    const noiseBuffer = buildPinkNoiseBuffer(context);
    const noiseSource = context.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;
    const noiseGain = context.createGain();
    noiseSource.connect(noiseGain);

    // Output destination for stream capture.
    const outputDestination = context.createMediaStreamDestination();

    // Signal path: source → lowpass → delay → saturation → output.
    source.connect(lowPassFilter);
    lowPassFilter.connect(delayNode);
    delayNode.connect(saturationNode);
    saturationNode.connect(outputDestination);

    // Noise path: noise → gain → output (mixed in independently).
    noiseGain.connect(outputDestination);

    noiseSource.start();

    return new AudioChain(
      context,
      lowPassFilter,
      lfo,
      lfoGain,
      saturationNode,
      noiseGain,
      outputDestination
    );
  }

  updateParameters(params: TapeParameters): void {
    const now = this.context.currentTime;

    // Tape bandwidth: lowpass cutoff frequency.
    this.lowPassFilter.frequency.setValueAtTime(params.lowPassCutoffHz, now);

    // Wow/flutter: LFO rate and depth.
    // LFO gain controls the ±delay deviation in seconds.
    this.lfo.frequency.setValueAtTime(params.wowFrequencyHz, now);
    const delayDeviation = (params.wowFlutterDepth * WOW_MAX_DELAY_SECONDS) / 2;
    this.lfoGain.gain.setValueAtTime(delayDeviation, now);

    // Noise level: convert dB to linear gain.
    this.noiseGain.gain.setValueAtTime(dbToLinear(params.tapeHissGainDb), now);

    // Saturation curve: regenerate from saturationAmount.
    this.saturationNode.curve = buildSaturationCurve(params.saturationAmount);
  }

  getOutputStream(): MediaStream {
    return this.outputDestination.stream;
  }
}
