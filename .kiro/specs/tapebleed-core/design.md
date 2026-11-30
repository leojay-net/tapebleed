# Design Document

## Overview

Tapebleed transforms modern video into authentic VHS tape footage through a physically-modelled degradation pipeline. The system consists of four major subsystems:

1. **Parameter Module**: Type-safe parameter definitions with validated ranges
2. **WebGL2 Tape Pipeline**: Six-stage shader pipeline simulating VHS visual artifacts
3. **Web Audio Chain**: Five-node audio graph simulating tape audio degradation
4. **React UI + Export System**: Haunted VCR interface with real-time preview and file export

The architecture prioritizes type safety, determinism, and real-time performance. All parameters flow from a single source of truth (the Parameter Module) through validated boundaries (zod schemas) to the rendering engines. The WebGL pipeline processes video at full frame rate using GPU fragment shaders. The Web Audio API processes audio with low latency. Both streams are synchronized and can be captured together for export.

A serverless mood-to-parameters route translates natural language descriptions into validated parameter sets, allowing users to describe aesthetic intent rather than manually tuning dozens of sliders. The system works offline with hand-tuned presets when the AI endpoint is unavailable.

### Key Design Decisions

**WebGL2 over Canvas2D**: Fragment shaders execute in parallel on the GPU, enabling real-time processing of HD video at 60fps. Canvas2D pixel manipulation would be too slow.

**Fixed shader order**: VHS tape degradation has a physical order (bandwidth limits affect tracking, tracking affects dropouts, etc.). The pipeline reflects this causal chain.

**Single parameter module**: Importing ranges and types from one module eliminates inconsistencies between UI controls, validation schemas, shader uniforms, and presets.

**Ping-pong texture rendering**: Each shader pass reads from one framebuffer texture and writes to another, allowing arbitrary pass composition without modifying source data.

**Zod validation at boundaries**: External inputs (uploaded files, AI responses, environment variables) are validated at entry points, preventing invalid data from propagating through the system.

**MediaRecorder over manual encoding**: Browser-native encoding is faster and produces smaller files than JavaScript-based encoding libraries.

## Architecture

### System Context Diagram

```mermaid
graph TB
    User[User]
    Browser[Tapebleed App<br/>Browser Environment]
    Vercel[Vercel Serverless<br/>Mood Route]
    OpenAI[OpenAI-Compatible<br/>Chat Endpoint]
    
    User -->|uploads video| Browser
    User -->|types mood| Browser
    User -->|adjusts parameters| Browser
    User -->|exports video| Browser
    
    Browser -->|POST /api/mood| Vercel
    Vercel -->|chat completion| OpenAI
    OpenAI -->|JSON parameters| Vercel
    Vercel -->|validated params| Browser
    
    Browser -->|downloads| User
```

### Component Architecture

```mermaid
graph TB
    subgraph Browser
        UI[UI Component<br/>React]
        PM[Parameter Module<br/>Types + Ranges]
        PV[Parameter Validator<br/>Zod Schema]
        TP[Tape Pipeline<br/>WebGL2]
        AC[Audio Chain<br/>Web Audio API]
        ES[Export System<br/>MediaRecorder]
        
        UI -->|imports types| PM
        UI -->|validates params| PV
        UI -->|sends params| TP
        UI -->|sends params| AC
        UI -->|captures streams| ES
        
        PV -->|imports ranges| PM
        TP -->|imports ranges| PM
        AC -->|imports ranges| PM
        
        TP -->|canvas stream| ES
        AC -->|audio stream| ES
    end
    
    subgraph Serverless
        MR[Mood Route<br/>POST /api/mood]
        MR -->|imports schema| PV
        MR -->|imports types| PM
    end
```

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Pipeline
    participant AudioChain
    participant Export
    
    User->>UI: Upload video file
    UI->>Pipeline: Initialize with video element
    UI->>AudioChain: Initialize with video element
    
    loop Every frame
        Pipeline->>Pipeline: Read video texture
        Pipeline->>Pipeline: Apply 6 shader passes
        Pipeline->>UI: Render to canvas
        AudioChain->>AudioChain: Process audio through 5 nodes
    end
    
    User->>UI: Click export
    UI->>Export: Capture canvas stream
    UI->>Export: Capture audio stream
    Export->>Export: MediaRecorder encode
    Export->>User: Download file
```

## Components and Interfaces

### Parameter Module

**Purpose**: Single source of truth for all parameter types, ranges, and presets.

**File**: `src/core/parameters.ts`

**Exports**:

```typescript
// Core type
export interface TapeParameters {
  // Luma/Chroma Pass
  lumaGainReduction: number;      // 0.0 - 1.0
  chromaBandwidthMHz: number;      // 0.3 - 1.5
  chromaBleedStrength: number;     // 0.0 - 1.0
  
  // Tracking Error Pass
  trackingErrorStrength: number;   // 0.0 - 1.0
  trackingJitterHz: number;        // 0.0 - 10.0
  
  // Head Switching Pass
  headSwitchingNoiseHeight: number; // 0 - 50 (pixels)
  headSwitchingNoiseIntensity: number; // 0.0 - 1.0
  
  // Dropout Pass
  dropoutFrequency: number;        // 0.0 - 1.0 (probability per frame)
  dropoutSizePx: number;           // 10 - 200
  dropoutCount: number;            // 0 - 20
  
  // Jitter Pass
  wowFrequencyHz: number;          // 0.1 - 3.0
  wowAmplitudePx: number;          // 0 - 50
  
  // Date Stamp Pass
  dateStampEnabled: boolean;
  dateStampText: string;           // max 20 chars
  dateStampPositionX: number;      // 0.0 - 1.0 (normalized)
  dateStampPositionY: number;      // 0.0 - 1.0 (normalized)
  dateStampOpacity: number;        // 0.0 - 1.0
  
  // Audio parameters
  tapeHissGainDb: number;          // -60 - 0
  wowFlutterDepth: number;         // 0.0 - 1.0
  saturationAmount: number;        // 0.0 - 1.0
  lowPassCutoffHz: number;         // 1000 - 8000
}

// Named range constants (example subset)
export const LUMA_GAIN_MIN = 0.0;
export const LUMA_GAIN_MAX = 1.0;
export const CHROMA_BW_MIN_MHZ = 0.3;
export const CHROMA_BW_MAX_MHZ = 1.5;
export const TRACKING_ERROR_MIN = 0.0;
export const TRACKING_ERROR_MAX = 1.0;
export const TRACKING_JITTER_MIN_HZ = 0.0;
export const TRACKING_JITTER_MAX_HZ = 10.0;
export const HEAD_SWITCH_HEIGHT_MIN = 0;
export const HEAD_SWITCH_HEIGHT_MAX = 50;
export const HEAD_SWITCH_INTENSITY_MIN = 0.0;
export const HEAD_SWITCH_INTENSITY_MAX = 1.0;
export const DROPOUT_FREQ_MIN = 0.0;
export const DROPOUT_FREQ_MAX = 1.0;
export const DROPOUT_SIZE_MIN_PX = 10;
export const DROPOUT_SIZE_MAX_PX = 200;
export const DROPOUT_COUNT_MIN = 0;
export const DROPOUT_COUNT_MAX = 20;
export const WOW_FREQ_MIN_HZ = 0.1;
export const WOW_FREQ_MAX_HZ = 3.0;
export const WOW_AMP_MIN_PX = 0;
export const WOW_AMP_MAX_PX = 50;
export const DATE_STAMP_MAX_LENGTH = 20;
export const DATE_POS_MIN = 0.0;
export const DATE_POS_MAX = 1.0;
export const DATE_OPACITY_MIN = 0.0;
export const DATE_OPACITY_MAX = 1.0;
export const HISS_GAIN_MIN_DB = -60;
export const HISS_GAIN_MAX_DB = 0;
export const WOW_FLUTTER_MIN = 0.0;
export const WOW_FLUTTER_MAX = 1.0;
export const SATURATION_MIN = 0.0;
export const SATURATION_MAX = 1.0;
export const LOW_PASS_MIN_HZ = 1000;
export const LOW_PASS_MAX_HZ = 8000;

// Presets
export const PRESET_MINT_CONDITION: TapeParameters = {
  lumaGainReduction: 0.1,
  chromaBandwidthMHz: 1.3,
  chromaBleedStrength: 0.2,
  trackingErrorStrength: 0.0,
  trackingJitterHz: 0.0,
  headSwitchingNoiseHeight: 5,
  headSwitchingNoiseIntensity: 0.1,
  dropoutFrequency: 0.0,
  dropoutSizePx: 10,
  dropoutCount: 0,
  wowFrequencyHz: 0.5,
  wowAmplitudePx: 1,
  dateStampEnabled: true,
  dateStampText: "12/25/1995  10:30AM",
  dateStampPositionX: 0.05,
  dateStampPositionY: 0.9,
  dateStampOpacity: 0.8,
  tapeHissGainDb: -40,
  wowFlutterDepth: 0.1,
  saturationAmount: 0.1,
  lowPassCutoffHz: 7000,
};

export const PRESET_WELL_LOVED: TapeParameters = {
  lumaGainReduction: 0.4,
  chromaBandwidthMHz: 0.8,
  chromaBleedStrength: 0.6,
  trackingErrorStrength: 0.3,
  trackingJitterHz: 2.0,
  headSwitchingNoiseHeight: 20,
  headSwitchingNoiseIntensity: 0.4,
  dropoutFrequency: 0.1,
  dropoutSizePx: 50,
  dropoutCount: 5,
  wowFrequencyHz: 1.5,
  wowAmplitudePx: 10,
  dateStampEnabled: true,
  dateStampText: "08/14/1998  3:45PM",
  dateStampPositionX: 0.05,
  dateStampPositionY: 0.9,
  dateStampOpacity: 0.7,
  tapeHissGainDb: -25,
  wowFlutterDepth: 0.4,
  saturationAmount: 0.5,
  lowPassCutoffHz: 4000,
};

export const PRESET_CURSED_TAPE: TapeParameters = {
  lumaGainReduction: 0.8,
  chromaBandwidthMHz: 0.4,
  chromaBleedStrength: 1.0,
  trackingErrorStrength: 0.9,
  trackingJitterHz: 8.0,
  headSwitchingNoiseHeight: 45,
  headSwitchingNoiseIntensity: 0.9,
  dropoutFrequency: 0.6,
  dropoutSizePx: 150,
  dropoutCount: 15,
  wowFrequencyHz: 2.8,
  wowAmplitudePx: 40,
  dateStampEnabled: true,
  dateStampText: "??/??/19??  ??:??",
  dateStampPositionX: 0.05,
  dateStampPositionY: 0.9,
  dateStampOpacity: 0.3,
  tapeHissGainDb: -10,
  wowFlutterDepth: 0.9,
  saturationAmount: 0.9,
  lowPassCutoffHz: 2000,
};
```

**Design Notes**:
- All parameters are numeric or boolean except `dateStampText` (string capped at 20 chars)
- Ranges are based on physical VHS limitations (e.g., chroma bandwidth 0.3-1.5 MHz reflects NTSC spec)
- Position values are normalized 0.0-1.0 to remain resolution-independent
- Presets span the degradation spectrum: pristine tape, typical wear, extreme degradation

---

### Parameter Validator

**Purpose**: Validate parameter objects against defined ranges using zod.

**File**: `src/core/validation.ts`

**Interface**:

```typescript
import { z } from 'zod';
import {
  TapeParameters,
  LUMA_GAIN_MIN, LUMA_GAIN_MAX,
  CHROMA_BW_MIN_MHZ, CHROMA_BW_MAX_MHZ,
  // ... import all range constants
} from './parameters';

export const TapeParametersSchema = z.object({
  lumaGainReduction: z.number()
    .min(LUMA_GAIN_MIN)
    .max(LUMA_GAIN_MAX),
  chromaBandwidthMHz: z.number()
    .min(CHROMA_BW_MIN_MHZ)
    .max(CHROMA_BW_MAX_MHZ),
  chromaBleedStrength: z.number()
    .min(0.0)
    .max(1.0),
  trackingErrorStrength: z.number()
    .min(TRACKING_ERROR_MIN)
    .max(TRACKING_ERROR_MAX),
  trackingJitterHz: z.number()
    .min(TRACKING_JITTER_MIN_HZ)
    .max(TRACKING_JITTER_MAX_HZ),
  headSwitchingNoiseHeight: z.number()
    .int()
    .min(HEAD_SWITCH_HEIGHT_MIN)
    .max(HEAD_SWITCH_HEIGHT_MAX),
  headSwitchingNoiseIntensity: z.number()
    .min(HEAD_SWITCH_INTENSITY_MIN)
    .max(HEAD_SWITCH_INTENSITY_MAX),
  dropoutFrequency: z.number()
    .min(DROPOUT_FREQ_MIN)
    .max(DROPOUT_FREQ_MAX),
  dropoutSizePx: z.number()
    .int()
    .min(DROPOUT_SIZE_MIN_PX)
    .max(DROPOUT_SIZE_MAX_PX),
  dropoutCount: z.number()
    .int()
    .min(DROPOUT_COUNT_MIN)
    .max(DROPOUT_COUNT_MAX),
  wowFrequencyHz: z.number()
    .min(WOW_FREQ_MIN_HZ)
    .max(WOW_FREQ_MAX_HZ),
  wowAmplitudePx: z.number()
    .min(WOW_AMP_MIN_PX)
    .max(WOW_AMP_MAX_PX),
  dateStampEnabled: z.boolean(),
  dateStampText: z.string()
    .max(DATE_STAMP_MAX_LENGTH),
  dateStampPositionX: z.number()
    .min(DATE_POS_MIN)
    .max(DATE_POS_MAX),
  dateStampPositionY: z.number()
    .min(DATE_POS_MIN)
    .max(DATE_POS_MAX),
  dateStampOpacity: z.number()
    .min(DATE_OPACITY_MIN)
    .max(DATE_OPACITY_MAX),
  tapeHissGainDb: z.number()
    .min(HISS_GAIN_MIN_DB)
    .max(HISS_GAIN_MAX_DB),
  wowFlutterDepth: z.number()
    .min(WOW_FLUTTER_MIN)
    .max(WOW_FLUTTER_MAX),
  saturationAmount: z.number()
    .min(SATURATION_MIN)
    .max(SATURATION_MAX),
  lowPassCutoffHz: z.number()
    .min(LOW_PASS_MIN_HZ)
    .max(LOW_PASS_MAX_HZ),
});

export type ValidationResult =
  | { success: true; data: TapeParameters }
  | { success: false; error: z.ZodError };

export function validateParameters(input: unknown): ValidationResult {
  const result = TapeParametersSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}
```

**Design Notes**:
- Uses zod's `safeParse` to return discriminated union rather than throwing
- All range constants are imported from parameter module, ensuring validation and UI use identical bounds
- Integer constraints applied where appropriate (pixel counts, dropout count)

---

### WebGL2 Tape Pipeline

**Purpose**: Six-stage fragment shader pipeline that transforms video frames into VHS-degraded output.

**File**: `src/rendering/TapePipeline.ts`

**Architecture**:

```mermaid
graph LR
    Video[Video Texture] --> Pass1[Luma/Chroma]
    Pass1 --> Pass2[Tracking Error]
    Pass2 --> Pass3[Head Switching]
    Pass3 --> Pass4[Dropout]
    Pass4 --> Pass5[Jitter]
    Pass5 --> Pass6[Date Stamp]
    Pass6 --> Canvas[Canvas Output]
```

**Interface**:

```typescript
export type PipelineError =
  | { type: 'WebGL2NotAvailable' }
  | { type: 'ShaderCompilationFailed'; pass: string; log: string }
  | { type: 'TextureUploadFailed'; reason: string };

export type PipelineResult<T> =
  | { success: true; value: T }
  | { success: false; error: PipelineError };

export class TapePipeline {
  private gl: WebGL2RenderingContext;
  private passes: ShaderPass[];
  private framebuffers: [WebGLFramebuffer, WebGLFramebuffer];
  private textures: [WebGLTexture, WebGLTexture];
  private videoTexture: WebGLTexture;
  
  static create(
    canvas: HTMLCanvasElement,
    videoElement: HTMLVideoElement
  ): PipelineResult<TapePipeline>;
  
  updateParameters(params: TapeParameters): void;
  
  renderFrame(timeMs: number): void;
  
  dispose(): void;
}

class ShaderPass {
  constructor(
    gl: WebGL2RenderingContext,
    fragmentShaderSource: string,
    uniformNames: string[]
  );
  
  compile(): PipelineResult<void>;
  
  setUniforms(uniforms: Record<string, number | boolean>): void;
  
  render(inputTexture: WebGLTexture, outputFramebuffer: WebGLFramebuffer): void;
}
```

**Ping-Pong Rendering Pattern**:

Each pass reads from one texture and writes to a framebuffer with the other texture attached. After rendering, the textures swap roles. This allows arbitrary pass chaining without overwriting the input.

```
Frame N:
  Pass 1: read texture A, write to FB with texture B
  Pass 2: read texture B, write to FB with texture A
  Pass 3: read texture A, write to FB with texture B
  ...
  Pass 6: read texture B, write to canvas
```

**Shader Pass Details**:

**Pass 1: Luma/Chroma Bandwidth Limiting**

Simulates VHS luma bandwidth (~3 MHz) and chroma bandwidth (0.3-1.5 MHz). Wider bandwidth kernel for luma, narrower for chroma, with configurable chroma bleed (horizontal smearing).

```glsl
// Fragment shader pseudocode
uniform sampler2D u_inputTexture;
uniform float u_lumaGainReduction;    // 0.0 - 1.0
uniform float u_chromaBandwidthMHz;   // 0.3 - 1.5
uniform float u_chromaBleedStrength;  // 0.0 - 1.0

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  // Convert to YCbCr
  float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  vec3 chroma = color.rgb - vec3(luma);
  
  // Apply luma gain reduction
  luma *= (1.0 - u_lumaGainReduction);
  
  // Horizontal blur for chroma based on bandwidth
  float blurRadius = mix(8.0, 2.0, u_chromaBandwidthMHz / 1.5);
  vec3 blurredChroma = horizontalGaussianBlur(u_inputTexture, uv, blurRadius);
  
  // Mix original and blurred chroma
  chroma = mix(chroma, blurredChroma, u_chromaBleedStrength);
  
  gl_FragColor = vec4(vec3(luma) + chroma, color.a);
}
```

**Pass 2: Tracking Error**

Simulates vertical sync instability. Time-varying vertical offset with jitter.

```glsl
uniform sampler2D u_inputTexture;
uniform float u_trackingErrorStrength; // 0.0 - 1.0
uniform float u_trackingJitterHz;      // 0.0 - 10.0
uniform float u_time;                   // milliseconds

void main() {
  vec2 uv = v_texCoord;
  
  // Low-frequency sine wave for tracking drift
  float drift = sin(u_time * 0.001 * u_trackingJitterHz) * u_trackingErrorStrength;
  
  // High-frequency noise for jitter
  float jitter = (fract(sin(u_time * 0.01) * 43758.5453) - 0.5) * 0.1 * u_trackingErrorStrength;
  
  // Offset varies by horizontal position (tracking error is not uniform)
  float offset = (drift + jitter) * 0.05 * uv.x;
  
  uv.y += offset;
  
  gl_FragColor = texture(u_inputTexture, uv);
}
```

**Pass 3: Head Switching Noise**

Adds noise band at bottom of frame where VCR heads switch.

```glsl
uniform sampler2D u_inputTexture;
uniform float u_headSwitchingNoiseHeight;    // 0 - 50 pixels
uniform float u_headSwitchingNoiseIntensity; // 0.0 - 1.0
uniform float u_resolution;                   // canvas height in pixels
uniform float u_time;

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  float pixelY = uv.y * u_resolution;
  float switchingBandTop = u_resolution - u_headSwitchingNoiseHeight;
  
  if (pixelY > switchingBandTop) {
    // Generate noise
    float noise = fract(sin(dot(uv + u_time * 0.001, vec2(12.9898, 78.233))) * 43758.5453);
    color.rgb = mix(color.rgb, vec3(noise), u_headSwitchingNoiseIntensity);
  }
  
  gl_FragColor = color;
}
```

**Pass 4: Dropout**

Simulates random rectangular regions of lost signal from oxide shedding.

```glsl
uniform sampler2D u_inputTexture;
uniform float u_dropoutFrequency;  // 0.0 - 1.0 (probability)
uniform float u_dropoutSizePx;     // 10 - 200
uniform int u_dropoutCount;        // 0 - 20
uniform float u_time;
uniform float u_randomSeed;        // changes per frame

// Pseudo-random generator seeded by time and position
float random(vec2 st, float seed) {
  return fract(sin(dot(st + seed, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  // Check if this pixel falls in any dropout region
  for (int i = 0; i < u_dropoutCount; i++) {
    float seed = u_randomSeed + float(i);
    
    // Random dropout center
    vec2 dropoutCenter = vec2(
      random(vec2(seed, 0.0), seed),
      random(vec2(seed, 1.0), seed)
    );
    
    // Random dropout size
    vec2 dropoutSize = vec2(u_dropoutSizePx) / vec2(u_resolution);
    
    // Check if pixel is inside dropout rectangle
    vec2 delta = abs(uv - dropoutCenter);
    if (delta.x < dropoutSize.x * 0.5 && delta.y < dropoutSize.y * 0.5) {
      // Replace with black or previous frame ghost
      color.rgb = color.rgb * 0.3; // darken significantly
    }
  }
  
  gl_FragColor = color;
}
```

**Pass 5: Jitter (Wow)**

Horizontal distortion from tape speed variation.

```glsl
uniform sampler2D u_inputTexture;
uniform float u_wowFrequencyHz;   // 0.1 - 3.0
uniform float u_wowAmplitudePx;   // 0 - 50
uniform float u_time;
uniform float u_resolution;       // canvas width

void main() {
  vec2 uv = v_texCoord;
  
  // Sine wave varying by vertical position
  float wowOffset = sin(u_time * 0.001 * u_wowFrequencyHz * 6.28318 + uv.y * 10.0);
  wowOffset *= u_wowAmplitudePx / u_resolution;
  
  uv.x += wowOffset;
  
  gl_FragColor = texture(u_inputTexture, uv);
}
```

**Pass 6: Date Stamp**

Renders camcorder-style date/time text overlay.

```glsl
uniform sampler2D u_inputTexture;
uniform sampler2D u_fontTexture;      // pre-rendered text texture
uniform bool u_dateStampEnabled;
uniform vec2 u_dateStampPosition;     // 0.0 - 1.0 normalized
uniform float u_dateStampOpacity;     // 0.0 - 1.0

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  if (u_dateStampEnabled) {
    // Calculate date stamp bounds
    vec2 stampSize = vec2(0.3, 0.05); // normalized size
    vec2 stampMin = u_dateStampPosition;
    vec2 stampMax = u_dateStampPosition + stampSize;
    
    if (uv.x >= stampMin.x && uv.x <= stampMax.x &&
        uv.y >= stampMin.y && uv.y <= stampMax.y) {
      // Sample font texture
      vec2 fontUV = (uv - stampMin) / stampSize;
      vec4 textColor = texture(u_fontTexture, fontUV);
      
      // Blend with background
      color.rgb = mix(color.rgb, textColor.rgb, textColor.a * u_dateStampOpacity);
    }
  }
  
  gl_FragColor = color;
}
```

**Design Notes**:
- Each shader uses explicit uniform names matching TapeParameters fields
- No magic numbers in shader code; all constants passed as uniforms
- Random number generation uses time-seeded hash functions (no need for separate noise textures)
- Date stamp requires pre-rendering text to a texture using Canvas2D, then sampling in shader
- All pixel measurements converted to normalized coordinates for resolution independence

---

### Web Audio Chain

**Purpose**: Five-node audio graph simulating VHS tape audio degradation.

**File**: `src/audio/AudioChain.ts`

**Architecture**:

```mermaid
graph LR
    Video[Video Audio] --> LP[Low Pass Filter]
    LP --> MD[Modulated Delay]
    MD --> SAT[Saturation]
    SAT --> HISS[Hiss Mix]
    NG[Noise Generator] --> HISS
    HISS --> OUT[Output]
```

**Interface**:

```typescript
export class AudioChain {
  private audioContext: AudioContext;
  private sourceNode: MediaElementAudioSourceNode;
  private lowPassFilter: BiquadFilterNode;
  private modulatedDelay: DelayNode;
  private lfoOscillator: OscillatorNode;
  private lfoGain: GainNode;
  private saturation: WaveShaperNode;
  private noiseGenerator: AudioBufferSourceNode;
  private noiseGain: GainNode;
  private outputGain: GainNode;
  private destination: MediaStreamAudioDestinationNode;
  
  constructor(videoElement: HTMLVideoElement);
  
  updateParameters(params: TapeParameters): void;
  
  getOutputStream(): MediaStream;
  
  dispose(): void;
}
```

**Node Details**:

**Low Pass Filter**: Limits audio bandwidth to typical VHS range (100 Hz - 8000 Hz).

```typescript
// In constructor
this.lowPassFilter = this.audioContext.createBiquadFilter();
this.lowPassFilter.type = 'lowpass';
this.lowPassFilter.Q.value = 0.7071; // Butterworth response

// In updateParameters
this.lowPassFilter.frequency.setValueAtTime(
  params.lowPassCutoffHz,
  this.audioContext.currentTime
);
```

**Modulated Delay**: Applies time-varying delay for wow and flutter.

```typescript
// In constructor
this.modulatedDelay = this.audioContext.createDelay(0.1); // max 100ms delay
this.modulatedDelay.delayTime.value = 0.01; // base 10ms delay

this.lfoOscillator = this.audioContext.createOscillator();
this.lfoOscillator.type = 'sine';
this.lfoOscillator.frequency.value = 1.5; // 1.5 Hz flutter

this.lfoGain = this.audioContext.createGain();
this.lfoGain.gain.value = 0.005; // ±5ms modulation depth

this.lfoOscillator.connect(this.lfoGain);
this.lfoGain.connect(this.modulatedDelay.delayTime);
this.lfoOscillator.start();

// In updateParameters
const wowFrequency = params.wowFrequencyHz * 0.5; // map to reasonable LFO range
const flutterDepth = params.wowFlutterDepth * 0.01; // scale to milliseconds

this.lfoOscillator.frequency.setValueAtTime(
  wowFrequency,
  this.audioContext.currentTime
);
this.lfoGain.gain.setValueAtTime(
  flutterDepth,
  this.audioContext.currentTime
);
```

**Saturation**: Non-linear distortion via waveshaping.

```typescript
// In constructor
this.saturation = this.audioContext.createWaveShaper();
this.saturation.oversample = '4x';

function createSaturationCurve(amount: number): Float32Array {
  const samples = 4096;
  const curve = new Float32Array(samples);
  const drive = 1 + amount * 10; // scale amount to drive factor
  
  for (let i = 0; i < samples; i++) {
    const x = (i * 2 / samples) - 1; // -1 to 1
    curve[i] = Math.tanh(x * drive);
  }
  
  return curve;
}

// In updateParameters
this.saturation.curve = createSaturationCurve(params.saturationAmount);
```

**Noise Generator**: Filtered pink noise for tape hiss.

```typescript
// In constructor
const bufferSize = this.audioContext.sampleRate * 2; // 2 seconds
const noiseBuffer = this.audioContext.createBuffer(
  1, // mono
  bufferSize,
  this.audioContext.sampleRate
);

const data = noiseBuffer.getChannelData(0);
let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

// Pink noise generation (Paul Kellet's refined method)
for (let i = 0; i < bufferSize; i++) {
  const white = Math.random() * 2 - 1;
  b0 = 0.99886 * b0 + white * 0.0555179;
  b1 = 0.99332 * b1 + white * 0.0750759;
  b2 = 0.96900 * b2 + white * 0.1538520;
  b3 = 0.86650 * b3 + white * 0.3104856;
  b4 = 0.55000 * b4 + white * 0.5329522;
  b5 = -0.7616 * b5 - white * 0.0168980;
  data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
  b6 = white * 0.115926;
}

this.noiseGenerator = this.audioContext.createBufferSource();
this.noiseGenerator.buffer = noiseBuffer;
this.noiseGenerator.loop = true;

this.noiseGain = this.audioContext.createGain();
this.noiseGain.gain.value = 0.0; // start silent

// In updateParameters
const hissLinearGain = Math.pow(10, params.tapeHissGainDb / 20); // dB to linear
this.noiseGain.gain.setValueAtTime(
  hissLinearGain,
  this.audioContext.currentTime
);
```

**Graph Connection**:

```typescript
// In constructor
this.sourceNode.connect(this.lowPassFilter);
this.lowPassFilter.connect(this.modulatedDelay);
this.modulatedDelay.connect(this.saturation);
this.saturation.connect(this.outputGain);

this.noiseGenerator.connect(this.noiseGain);
this.noiseGain.connect(this.outputGain);

this.destination = this.audioContext.createMediaStreamDestination();
this.outputGain.connect(this.destination);

this.noiseGenerator.start();
```

**Design Notes**:
- MediaStreamAudioDestinationNode produces a MediaStream compatible with MediaRecorder
- LFO (Low Frequency Oscillator) modulates delay time for pitch warbling
- Pink noise is pre-generated at construction time and looped for efficiency
- Parameter updates use `setValueAtTime` to avoid audio glitches from abrupt changes
- All parameter ranges imported from parameter module

---

### Mood Route

**Purpose**: Serverless function that converts mood descriptions to validated TapeParameters.

**File**: `api/mood.ts` (Vercel serverless function format)

**Interface**:

```typescript
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { validateParameters } from '../src/core/validation';
import type { TapeParameters } from '../src/core/parameters';

type MoodRequest = {
  mood: string;
};

type MoodResponse =
  | { success: true; parameters: TapeParameters }
  | { success: false; error: string; code: MoodErrorCode };

type MoodErrorCode =
  | 'MISSING_MOOD'
  | 'INVALID_MOOD_TYPE'
  | 'MISSING_CONFIG'
  | 'MODEL_REQUEST_FAILED'
  | 'MALFORMED_RESPONSE'
  | 'VALIDATION_FAILED';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse<MoodResponse>
): Promise<void>;
```

**Implementation Flow**:

1. Validate HTTP method (POST only)
2. Parse and validate request body (must have `mood` string)
3. Check environment variables (BASE_URL, API_KEY, MODEL_NAME)
4. Construct prompt with mood and parameter schema documentation
5. Call OpenAI-compatible chat endpoint
6. Parse response as JSON
7. Validate with zod schema
8. Return validated parameters or typed error

**Prompt Construction**:

```typescript
function buildPrompt(mood: string): string {
  return `You are a VHS tape parameter generator. Convert the user's mood description into a JSON object matching the TapeParameters schema.

Schema:
- lumaGainReduction: 0.0-1.0 (0 = bright, 1 = very dark)
- chromaBandwidthMHz: 0.3-1.5 (lower = more color bleed)
- chromaBleedStrength: 0.0-1.0 (color smearing)
- trackingErrorStrength: 0.0-1.0 (vertical distortion)
- trackingJitterHz: 0.0-10.0 (tracking instability speed)
- headSwitchingNoiseHeight: 0-50 pixels (noise band height)
- headSwitchingNoiseIntensity: 0.0-1.0
- dropoutFrequency: 0.0-1.0 (how often dropouts occur)
- dropoutSizePx: 10-200 pixels
- dropoutCount: 0-20
- wowFrequencyHz: 0.1-3.0 (tape speed variation rate)
- wowAmplitudePx: 0-50 (horizontal jitter amount)
- dateStampEnabled: boolean
- dateStampText: string (max 20 chars, e.g., "12/25/1995  10:30AM")
- dateStampPositionX: 0.0-1.0 (0 = left, 1 = right)
- dateStampPositionY: 0.0-1.0 (0 = top, 1 = bottom)
- dateStampOpacity: 0.0-1.0
- tapeHissGainDb: -60 to 0 dB
- wowFlutterDepth: 0.0-1.0 (audio pitch warble)
- saturationAmount: 0.0-1.0 (audio distortion)
- lowPassCutoffHz: 1000-8000 Hz (audio brightness)

User mood: "${mood}"

Respond with ONLY a JSON object. No explanation, no markdown code blocks, just the raw JSON.`;
}
```

**Error Handling**:

```typescript
// Missing configuration
if (!process.env.MOOD_MODEL_API_KEY) {
  return res.status(503).json({
    success: false,
    error: 'Mood feature is unavailable (missing API key)',
    code: 'MISSING_CONFIG',
  });
}

// Model request failure
try {
  const response = await fetch(/* ... */);
  if (!response.ok) {
    return res.status(502).json({
      success: false,
      error: `Model request failed: ${response.statusText}`,
      code: 'MODEL_REQUEST_FAILED',
    });
  }
} catch (err) {
  return res.status(502).json({
    success: false,
    error: `Model request failed: ${err.message}`,
    code: 'MODEL_REQUEST_FAILED',
  });
}

// Malformed JSON
let parsed: unknown;
try {
  parsed = JSON.parse(responseText);
} catch (err) {
  return res.status(422).json({
    success: false,
    error: 'Model returned invalid JSON',
    code: 'MALFORMED_RESPONSE',
  });
}

// Schema validation failure
const validation = validateParameters(parsed);
if (!validation.success) {
  return res.status(422).json({
    success: false,
    error: `Model returned out-of-range parameters: ${validation.error.message}`,
    code: 'VALIDATION_FAILED',
  });
}

// Success
return res.status(200).json({
  success: true,
  parameters: validation.data,
});
```

**Design Notes**:
- Vercel serverless functions auto-deploy from `/api` directory
- Environment variables configured in Vercel dashboard
- Prompt includes all parameter ranges to guide model output
- Response is validated before returning to ensure frontend never receives invalid data
- If API key is missing, app still works with presets (feature degradation, not failure)

---

### Export System

**Purpose**: Capture processed video and audio streams and encode to downloadable file.

**File**: `src/export/ExportSystem.ts`

**Interface**:

```typescript
export type ExportFormat = 'video/webm' | 'video/mp4';

export type ExportError =
  | { type: 'MediaRecorderNotSupported' }
  | { type: 'FormatNotSupported'; format: ExportFormat }
  | { type: 'RecordingFailed'; reason: string };

export type ExportResult<T> =
  | { success: true; value: T }
  | { success: false; error: ExportError };

export type ExportProgress = {
  currentTimeSeconds: number;
  durationSeconds: number;
  percentage: number;
};

export class ExportSystem {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private progressCallback: ((progress: ExportProgress) => void) | null = null;
  
  constructor(
    private canvasStream: MediaStream,
    private audioStream: MediaStream,
    private videoElement: HTMLVideoElement
  );
  
  static detectSupportedFormat(): ExportFormat | null;
  
  startRecording(
    format: ExportFormat,
    onProgress?: (progress: ExportProgress) => void
  ): ExportResult<void>;
  
  stopRecording(): Promise<ExportResult<Blob>>;
  
  downloadBlob(blob: Blob, filename: string): void;
}
```

**Format Detection**:

```typescript
static detectSupportedFormat(): ExportFormat | null {
  if (MediaRecorder.isTypeSupported('video/mp4')) {
    return 'video/mp4';
  }
  if (MediaRecorder.isTypeSupported('video/webm')) {
    return 'video/webm';
  }
  return null;
}
```

**Recording Flow**:

```typescript
startRecording(
  format: ExportFormat,
  onProgress?: (progress: ExportProgress) => void
): ExportResult<void> {
  if (!MediaRecorder.isTypeSupported(format)) {
    return {
      success: false,
      error: { type: 'FormatNotSupported', format },
    };
  }
  
  // Combine video and audio streams
  const combinedStream = new MediaStream([
    ...this.canvasStream.getVideoTracks(),
    ...this.audioStream.getAudioTracks(),
  ]);
  
  try {
    this.mediaRecorder = new MediaRecorder(combinedStream, {
      mimeType: format,
      videoBitsPerSecond: 5000000, // 5 Mbps
      audioBitsPerSecond: 128000,  // 128 kbps
    });
  } catch (err) {
    return {
      success: false,
      error: { type: 'RecordingFailed', reason: err.message },
    };
  }
  
  this.recordedChunks = [];
  this.progressCallback = onProgress || null;
  
  this.mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      this.recordedChunks.push(event.data);
    }
  };
  
  this.mediaRecorder.start(100); // request data every 100ms
  
  // Seek video to start and play
  this.videoElement.currentTime = 0;
  this.videoElement.play();
  
  // Monitor progress
  this.startProgressMonitoring();
  
  return { success: true, value: undefined };
}

private startProgressMonitoring(): void {
  const interval = setInterval(() => {
    if (!this.videoElement || !this.progressCallback) {
      clearInterval(interval);
      return;
    }
    
    const current = this.videoElement.currentTime;
    const duration = this.videoElement.duration;
    
    if (current >= duration) {
      clearInterval(interval);
      this.stopRecording();
      return;
    }
    
    this.progressCallback({
      currentTimeSeconds: current,
      durationSeconds: duration,
      percentage: (current / duration) * 100,
    });
  }, 100);
}

async stopRecording(): Promise<ExportResult<Blob>> {
  return new Promise((resolve) => {
    if (!this.mediaRecorder) {
      resolve({
        success: false,
        error: { type: 'RecordingFailed', reason: 'No active recording' },
      });
      return;
    }
    
    this.mediaRecorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, {
        type: this.mediaRecorder!.mimeType,
      });
      
      this.videoElement.pause();
      
      resolve({ success: true, value: blob });
    };
    
    this.mediaRecorder.stop();
  });
}

downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  
  URL.revokeObjectURL(url);
}
```

**Design Notes**:
- MediaRecorder automatically handles muxing video and audio
- Bitrate settings chosen for quality/size balance (5 Mbps video, 128 kbps audio)
- Progress monitoring polls video element playback position
- Recording automatically stops when video reaches end
- Blob download uses temporary object URL and hidden anchor element
- Format detection done at initialization, not per export

---

### UI Component

**Purpose**: Haunted VCR interface with parameter controls, preview, and export.

**File**: `src/components/TapebleedUI.tsx`

**Component Hierarchy**:

```
TapebleedUI
├── VideoUpload (empty state)
├── VideoPreview (canvas display)
├── ParameterControls
│   ├── PresetSelector
│   ├── MoodInput
│   └── ManualControls
│       ├── LumaChromaControls
│       ├── TrackingControls
│       ├── HeadSwitchingControls
│       ├── DropoutControls
│       ├── JitterControls
│       ├── DateStampControls
│       └── AudioControls
├── ExportButton
└── ErrorDisplay
```

**State Management**:

```typescript
type UIState =
  | { type: 'empty' }
  | { type: 'loaded'; videoElement: HTMLVideoElement }
  | { type: 'playing'; videoElement: HTMLVideoElement }
  | { type: 'exporting'; progress: ExportProgress }
  | { type: 'error'; message: string };

type MoodState =
  | { type: 'idle' }
  | { type: 'loading' }
  | { type: 'success'; parameters: TapeParameters }
  | { type: 'error'; message: string };

function TapebleedUI() {
  const [uiState, setUIState] = useState<UIState>({ type: 'empty' });
  const [moodState, setMoodState] = useState<MoodState>({ type: 'idle' });
  const [parameters, setParameters] = useState<TapeParameters>(PRESET_MINT_CONDITION);
  const [moodAvailable, setMoodAvailable] = useState(true);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pipelineRef = useRef<TapePipeline | null>(null);
  const audioChainRef = useRef<AudioChain | null>(null);
  const exportSystemRef = useRef<ExportSystem | null>(null);
  
  // ... implementation
}
```

**Key Interactions**:

**Video Upload**:

```typescript
async function handleVideoUpload(file: File) {
  const videoElement = document.createElement('video');
  videoElement.src = URL.createObjectURL(file);
  videoElement.loop = true;
  videoElement.muted = false;
  
  await new Promise((resolve) => {
    videoElement.onloadedmetadata = resolve;
  });
  
  const canvas = canvasRef.current!;
  canvas.width = videoElement.videoWidth;
  canvas.height = videoElement.videoHeight;
  
  const pipelineResult = TapePipeline.create(canvas, videoElement);
  if (!pipelineResult.success) {
    setUIState({ type: 'error', message: formatError(pipelineResult.error) });
    return;
  }
  
  pipelineRef.current = pipelineResult.value;
  audioChainRef.current = new AudioChain(videoElement);
  
  pipelineRef.current.updateParameters(parameters);
  audioChainRef.current.updateParameters(parameters);
  
  videoElement.play();
  startRenderLoop();
  
  setUIState({ type: 'playing', videoElement });
}

function startRenderLoop() {
  function render(timeMs: number) {
    if (pipelineRef.current && uiState.type !== 'empty') {
      pipelineRef.current.renderFrame(timeMs);
      requestAnimationFrame(render);
    }
  }
  requestAnimationFrame(render);
}
```

**Preset Selection**:

```typescript
function handlePresetSelect(preset: TapeParameters) {
  setParameters(preset);
  if (pipelineRef.current) {
    pipelineRef.current.updateParameters(preset);
  }
  if (audioChainRef.current) {
    audioChainRef.current.updateParameters(preset);
  }
}
```

**Mood Submission**:

```typescript
async function handleMoodSubmit(mood: string) {
  setMoodState({ type: 'loading' });
  
  try {
    const response = await fetch('/api/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood }),
    });
    
    const data: MoodResponse = await response.json();
    
    if (!data.success) {
      setMoodState({ type: 'error', message: data.error });
      return;
    }
    
    setParameters(data.parameters);
    if (pipelineRef.current) {
      pipelineRef.current.updateParameters(data.parameters);
    }
    if (audioChainRef.current) {
      audioChainRef.current.updateParameters(data.parameters);
    }
    
    setMoodState({ type: 'success', parameters: data.parameters });
  } catch (err) {
    setMoodState({ type: 'error', message: 'Network request failed' });
  }
}
```

**Export**:

```typescript
async function handleExport() {
  if (uiState.type !== 'playing') return;
  
  const format = ExportSystem.detectSupportedFormat();
  if (!format) {
    setUIState({ type: 'error', message: 'Your browser does not support video export' });
    return;
  }
  
  const canvasStream = canvasRef.current!.captureStream(60); // 60 fps
  const audioStream = audioChainRef.current!.getOutputStream();
  
  exportSystemRef.current = new ExportSystem(
    canvasStream,
    audioStream,
    uiState.videoElement
  );
  
  const startResult = exportSystemRef.current.startRecording(
    format,
    (progress) => setUIState({ type: 'exporting', progress })
  );
  
  if (!startResult.success) {
    setUIState({ type: 'error', message: formatError(startResult.error) });
    return;
  }
  
  // Recording will auto-stop when video ends
  const stopResult = await exportSystemRef.current.stopRecording();
  
  if (!stopResult.success) {
    setUIState({ type: 'error', message: formatError(stopResult.error) });
    return;
  }
  
  const extension = format === 'video/mp4' ? 'mp4' : 'webm';
  const filename = `tapebleed-${Date.now()}.${extension}`;
  exportSystemRef.current.downloadBlob(stopResult.value, filename);
  
  setUIState({ type: 'playing', videoElement: uiState.videoElement });
}
```

**Design Tokens** (CSS Variables):

```css
:root {
  /* Colors */
  --color-primary: #FFB000;        /* phosphor amber */
  --color-bg-dark: #0A0A0A;        /* near-black */
  --color-bg-light: #1A1A1A;
  --color-text-primary: #E8E0D5;   /* bone */
  --color-text-secondary: #A0A0A0;
  --color-error: #CC3333;          /* tape-error red */
  
  /* Spacing */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  
  /* Typography */
  --font-display: 'VCRMono', monospace;
  --font-body: 'Inter', sans-serif;
  --font-mono: 'SpaceMono', monospace;
  
  --text-xs: 12px;
  --text-sm: 14px;
  --text-md: 16px;
  --text-lg: 20px;
  --text-xl: 24px;
  
  /* Motion */
  --duration-fast: 150ms;
  --duration-normal: 300ms;
  --duration-slow: 500ms;
  --easing: cubic-bezier(0.4, 0.0, 0.2, 1);
  
  /* Radius */
  --radius-sm: 2px;
  --radius-md: 4px;
  
  /* Touch targets */
  --touch-target-min: 44px;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --duration-fast: 0ms;
    --duration-normal: 0ms;
    --duration-slow: 0ms;
  }
}
```

**Accessibility**:

- All controls have visible focus rings with WCAG AA contrast (3:1 against background)
- Tab order flows top-to-bottom: upload → presets → mood → manual controls → export
- Sliders operable with arrow keys (step adjustments)
- Error messages announced via `aria-live="polite"` regions
- Loading states indicated with `aria-busy="true"`
- Disabled controls marked with `disabled` attribute and visually dimmed

**Responsive Breakpoints**:

```css
/* Mobile: 360px - 767px */
@media (max-width: 767px) {
  .parameter-controls {
    flex-direction: column;
    gap: var(--space-md);
  }
  
  .video-preview {
    max-width: 100%;
    aspect-ratio: 16/9;
  }
}

/* Desktop: 768px+ */
@media (min-width: 768px) {
  .parameter-controls {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-lg);
  }
  
  .video-preview {
    max-width: 1280px;
  }
}
```

---

## Data Models

### TapeParameters

Already defined in Parameter Module section. This is the central data model flowing through the entire system.

### UI State

```typescript
type UIState =
  | { type: 'empty' }
  | { type: 'loaded'; videoElement: HTMLVideoElement }
  | { type: 'playing'; videoElement: HTMLVideoElement }
  | { type: 'exporting'; progress: ExportProgress }
  | { type: 'error'; message: string };
```

Discriminated union representing the five possible UI states. `empty` is the initial state before video upload. `loaded` is after upload but before playback. `playing` is during preview. `exporting` is during MediaRecorder capture. `error` is for any failure condition.

### Export Progress

```typescript
type ExportProgress = {
  currentTimeSeconds: number;
  durationSeconds: number;
  percentage: number;
};
```

Progress information emitted during export, used to update UI progress bar.

### Mood API Request/Response

```typescript
type MoodRequest = {
  mood: string;
};

type MoodResponse =
  | { success: true; parameters: TapeParameters }
  | { success: false; error: string; code: MoodErrorCode };

type MoodErrorCode =
  | 'MISSING_MOOD'
  | 'INVALID_MOOD_TYPE'
  | 'MISSING_CONFIG'
  | 'MODEL_REQUEST_FAILED'
  | 'MALFORMED_RESPONSE'
  | 'VALIDATION_FAILED';
```

Request and response types for the mood endpoint. Response is a discriminated union allowing type-safe error handling in the UI.

### Error Types

```typescript
// Pipeline errors
type PipelineError =
  | { type: 'WebGL2NotAvailable' }
  | { type: 'ShaderCompilationFailed'; pass: string; log: string }
  | { type: 'TextureUploadFailed'; reason: string };

// Export errors
type ExportError =
  | { type: 'MediaRecorderNotSupported' }
  | { type: 'FormatNotSupported'; format: ExportFormat }
  | { type: 'RecordingFailed'; reason: string };
```

Typed errors with contextual information. Using discriminated unions ensures exhaustive error handling at compile time.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Preset Validation

*For any* preset defined in the Parameter_Module, validation with the Parameter_Validator SHALL succeed and return an equivalent TapeParameters object.

**Validates: Requirements 1.3**

### Property 2: Out-of-Range Parameter Rejection

*For any* TapeParameters object where at least one parameter value is outside its defined range, the Parameter_Validator SHALL reject validation with a typed error.

**Validates: Requirements 2.2**

### Property 3: Missing Field Rejection

*For any* parameter object missing at least one required TapeParameters field, the Parameter_Validator SHALL reject validation with a typed error.

**Validates: Requirements 2.3**

### Property 4: Type Violation Rejection

*For any* parameter object where at least one field has an incorrect type, the Parameter_Validator SHALL reject validation with a typed error.

**Validates: Requirements 2.4**

### Property 5: Valid Parameter Round-Trip

*For any* valid TapeParameters object, validating with the Parameter_Validator SHALL succeed and return an equivalent object with all field values preserved.

**Validates: Requirements 2.5**

### Property 6: Shader Uniform Correctness

*For any* valid TapeParameters object, when the Tape_Pipeline updates parameters, all shader uniforms SHALL be set to values matching the corresponding TapeParameters fields.

**Validates: Requirements 5.1, 5.4**

### Property 7: Audio Node Configuration Correctness

*For any* valid TapeParameters object, when the Audio_Chain updates parameters, all audio node settings (low-pass frequency, delay modulation, noise gain, saturation curve) SHALL match the corresponding TapeParameters fields.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 8: Mood Response Validation Handling

*For any* JSON response from the Mood_Model (valid or invalid), the Mood_Route SHALL correctly validate it and return either HTTP 200 with validated parameters (if valid) or HTTP 422 with a typed error (if invalid or malformed).

**Validates: Requirements 12.1, 12.2, 12.3, 12.4**

<function_calls>
<invoke name="prework">
<parameter name="featureName">tapebleed-core


## Error Handling

### Error Classification

Errors in Tapebleed fall into four categories:

1. **User Errors**: Recoverable issues caused by user input (invalid video format, empty mood field)
2. **Environment Errors**: Missing browser capabilities or configuration (WebGL2 unavailable, missing API key)
3. **External Service Errors**: Failures from external dependencies (AI model timeout, network failure)
4. **Internal Errors**: Unexpected failures in application logic (shader compilation failure, state corruption)

### Error Representation

All errors are represented as discriminated unions with a `type` field for type-safe handling:

```typescript
type PipelineError =
  | { type: 'WebGL2NotAvailable' }
  | { type: 'ShaderCompilationFailed'; pass: string; log: string }
  | { type: 'TextureUploadFailed'; reason: string };

type ExportError =
  | { type: 'MediaRecorderNotSupported' }
  | { type: 'FormatNotSupported'; format: ExportFormat }
  | { type: 'RecordingFailed'; reason: string };

type MoodErrorCode =
  | 'MISSING_MOOD'
  | 'INVALID_MOOD_TYPE'
  | 'MISSING_CONFIG'
  | 'MODEL_REQUEST_FAILED'
  | 'MALFORMED_RESPONSE'
  | 'VALIDATION_FAILED';
```

### Error Handling Strategy by Component

**Parameter Validation**:
- **Strategy**: Fail fast at boundaries
- **Handling**: Return typed `ValidationResult` with zod error details
- **User Experience**: Show field-level validation errors in UI with specific messages
- **Recovery**: User corrects input or selects valid preset

**WebGL Pipeline**:
- **Strategy**: Check capabilities at initialization, handle compilation errors gracefully
- **Handling**: Return typed `PipelineResult` for all operations
- **User Experience**: Show clear error message if WebGL2 unavailable; display shader compilation logs for internal errors
- **Recovery**: For WebGL2 unavailability, no recovery (browser requirement). For shader errors, fall back to default parameters or disable specific effects.

**Audio Chain**:
- **Strategy**: Degrade gracefully if Web Audio API unavailable
- **Handling**: Try-catch around audio context creation, log but don't block video rendering
- **User Experience**: Show warning that audio processing is unavailable
- **Recovery**: Video effects continue working; export contains original audio

**Mood Route**:
- **Strategy**: Explicit error codes for each failure mode
- **Handling**: HTTP status codes match error categories (400 for user error, 422 for validation, 502/503 for external service)
- **User Experience**: Display specific error message; keep previous parameters on failure
- **Recovery**: User refines mood prompt or uses manual controls

**Export System**:
- **Strategy**: Check format support before starting, monitor recording for errors
- **Handling**: Return typed `ExportResult` from all operations
- **User Experience**: Show format compatibility warning before export; display progress during recording
- **Recovery**: For format unsupported, inform user. For recording failure, allow retry.

**UI Component**:
- **Strategy**: Centralized error state in top-level component
- **Handling**: All errors bubble up to UIState error variant
- **User Experience**: Prominent error display with tape-error red styling; clear recovery actions
- **Recovery**: Provide "try again" or "reset" actions; preserve user's parameter adjustments when possible

### Error Messages

Error messages follow these principles:
- **Specific**: State what went wrong and which component failed
- **Actionable**: Suggest what the user can do to recover
- **Concise**: No technical jargon in user-facing messages (shader logs hidden in details)
- **Calm**: Match the restrained aesthetic; no exclamation marks or alarming language

Examples:

| Error Type | User Message |
|------------|--------------|
| WebGL2NotAvailable | "Your browser doesn't support WebGL2. Try Chrome, Firefox, or Edge." |
| ShaderCompilationFailed | "Video processing failed to initialize. Please refresh the page." |
| MoodAPIKeyMissing | "The mood feature is unavailable. Use presets or manual controls." |
| MoodValidationFailed | "The mood description produced invalid parameters. Try a different description." |
| ExportFormatUnsupported | "Your browser doesn't support video export. Try Chrome or Edge." |
| VideoUploadFailed | "Could not load video. Try a different file (MP4 or WebM)." |

### Logging

**Development**: All errors logged to console with full context (stack traces, parameter values, state dumps)

**Production**: 
- User errors: Not logged (expected behavior)
- Environment errors: Log once per session with browser/device info
- External service errors: Log with request/response details (excluding API keys)
- Internal errors: Log with full context for debugging

No third-party error tracking service to maintain privacy (no server-side video storage, no telemetry).

---

## Testing Strategy

### Testing Pyramid

```
           /\
          /  \  E2E Tests (Playwright)
         /____\
        /      \
       / Unit   \ Property-Based Tests (Vitest + fast-check)
      /  Tests   \
     /____________\
```

### Unit Tests (Vitest)

**Scope**: Individual functions and components in isolation with mocked dependencies.

**Coverage**:
- Parameter Module: Verify constants are exported and have correct values
- Error formatting helpers
- UI component rendering with specific props
- Audio curve generation functions
- Export filename generation
- Shader source string concatenation

**Characteristics**:
- Fast execution (< 1ms per test)
- No browser APIs (mocked)
- Focused on specific examples and edge cases
- Used for concrete scenarios, not exhaustive coverage

**Example**:

```typescript
describe('formatExportFilename', () => {
  it('generates filename with timestamp and format extension', () => {
    const filename = formatExportFilename('video/mp4');
    expect(filename).toMatch(/^tapebleed-\d+\.mp4$/);
  });
  
  it('uses webm extension for webm format', () => {
    const filename = formatExportFilename('video/webm');
    expect(filename).toEndWith('.webm');
  });
});
```

### Property-Based Tests (Vitest + fast-check)

**Library**: [fast-check](https://fast-check.dev/) for TypeScript/JavaScript property-based testing

**Scope**: Universal properties that should hold across all valid inputs

**Configuration**: Minimum 100 iterations per property test (to explore input space adequately)

**Coverage**: Implements the 8 correctness properties defined in the design document

**Tagging Convention**: Each property test tagged with a comment referencing the design property:

```typescript
/**
 * Feature: tapebleed-core, Property 1: Preset Validation
 */
it('all presets validate successfully', () => {
  fc.assert(
    fc.property(
      fc.constantFrom(PRESET_MINT_CONDITION, PRESET_WELL_LOVED, PRESET_CURSED_TAPE),
      (preset) => {
        const result = validateParameters(preset);
        expect(result.success).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property Test Examples**:

**Property 2: Out-of-Range Parameter Rejection**

```typescript
/**
 * Feature: tapebleed-core, Property 2: Out-of-Range Parameter Rejection
 */
it('rejects parameters with out-of-range values', () => {
  fc.assert(
    fc.property(
      fc.record({
        ...validParameterArbitraries,
        // Override one field with out-of-range value
        lumaGainReduction: fc.oneof(
          fc.double({ max: LUMA_GAIN_MIN - 0.1 }), // below min
          fc.double({ min: LUMA_GAIN_MAX + 0.1 })  // above max
        ),
      }),
      (params) => {
        const result = validateParameters(params);
        expect(result.success).toBe(false);
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property 5: Valid Parameter Round-Trip**

```typescript
/**
 * Feature: tapebleed-core, Property 5: Valid Parameter Round-Trip
 */
it('valid parameters round-trip through validation', () => {
  fc.assert(
    fc.property(
      fc.record({
        lumaGainReduction: fc.double({ min: LUMA_GAIN_MIN, max: LUMA_GAIN_MAX }),
        chromaBandwidthMHz: fc.double({ min: CHROMA_BW_MIN_MHZ, max: CHROMA_BW_MAX_MHZ }),
        // ... all other fields with valid ranges
      }),
      (params) => {
        const result = validateParameters(params);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toEqual(params);
        }
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property 6: Shader Uniform Correctness**

```typescript
/**
 * Feature: tapebleed-core, Property 6: Shader Uniform Correctness
 */
it('shader uniforms match parameter values', () => {
  // This test requires mocking WebGL uniform setters
  const mockGL = createMockWebGL2Context();
  const uniformCalls: Map<string, number> = new Map();
  
  mockGL.uniform1f = (location, value) => {
    uniformCalls.set(location.name, value);
  };
  
  fc.assert(
    fc.property(
      generateValidParameters(),
      (params) => {
        const pipeline = new TapePipeline(mockGL, mockVideoElement);
        pipeline.updateParameters(params);
        
        expect(uniformCalls.get('u_lumaGainReduction')).toBe(params.lumaGainReduction);
        expect(uniformCalls.get('u_chromaBandwidthMHz')).toBe(params.chromaBandwidthMHz);
        // ... verify all uniforms
      }
    ),
    { numRuns: 100 }
  );
});
```

### Integration Tests (Vitest with jsdom or Playwright)

**Scope**: Multi-component interactions with real browser APIs (where possible) or high-fidelity mocks

**Coverage**:
- Pipeline initialization with real WebGL context (using headless GL or Playwright)
- Audio chain initialization with real Web Audio API
- Mood route with mocked fetch responses
- UI state transitions (empty → loaded → playing → exporting)
- MediaRecorder integration with mock streams

**Characteristics**:
- Slower execution (10-100ms per test)
- Uses real browser APIs where possible
- Tests integration between components
- Verifies specific scenarios end-to-end within subsystems

**Example**:

```typescript
describe('TapePipeline integration', () => {
  it('initializes all shader passes in correct order', async () => {
    const canvas = document.createElement('canvas');
    const video = document.createElement('video');
    video.src = 'test-video.mp4';
    
    await new Promise(resolve => video.onloadedmetadata = resolve);
    
    const result = TapePipeline.create(canvas, video);
    
    expect(result.success).toBe(true);
    if (result.success) {
      const pipeline = result.value;
      const passOrder = pipeline.getPassOrder(); // test-only method
      expect(passOrder).toEqual([
        'Luma_Chroma_Pass',
        'Tracking_Error_Pass',
        'Head_Switching_Pass',
        'Dropout_Pass',
        'Jitter_Pass',
        'Date_Stamp_Pass',
      ]);
    }
  });
});
```

### End-to-End Tests (Playwright)

**Scope**: Full user flows in real browser environments

**Coverage** (as specified in requirements):
- Video upload and preview at 360px viewport width
- Video upload and preview at 1280px viewport width
- Preset selection changes visible parameters
- Parameter adjustment updates preview (visual regression)
- Export initiates MediaRecorder and triggers download
- Keyboard navigation through all controls
- Focus indicators visible on all interactive elements
- Axe accessibility checks on empty, loaded, loading, and error states

**Characteristics**:
- Slowest execution (seconds per test)
- Real browser automation (Chromium, Firefox, WebKit)
- Tests actual user interactions
- Visual regression detection (screenshot comparison)
- Accessibility auditing (axe-core)

**Example**:

```typescript
test('uploads video and displays preview at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  
  // Empty state
  await expect(page.locator('[data-testid="empty-state"]')).toBeVisible();
  
  // Upload video
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles('test-fixtures/sample-video.mp4');
  
  // Wait for video to load
  await expect(page.locator('[data-testid="video-preview"]')).toBeVisible();
  
  // Verify canvas is rendering
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  
  // Take screenshot for visual regression
  await expect(page).toHaveScreenshot('preview-360px.png');
});

test('meets accessibility standards', async ({ page }) => {
  await page.goto('/');
  
  // Run axe on empty state
  const emptyResults = await new AxeBuilder({ page }).analyze();
  expect(emptyResults.violations).toEqual([]);
  
  // Upload video and check loaded state
  await page.locator('input[type="file"]').setInputFiles('test-fixtures/sample-video.mp4');
  await page.waitForSelector('[data-testid="video-preview"]');
  
  const loadedResults = await new AxeBuilder({ page }).analyze();
  expect(loadedResults.violations).toEqual([]);
});
```

### Test Organization

```
tests/
├── unit/
│   ├── parameters.test.ts         # Parameter module exports
│   ├── validation.test.ts         # Zod schema unit tests
│   ├── audio-curves.test.ts       # Audio curve generation
│   └── utils.test.ts              # Helper functions
├── property/
│   ├── validation.property.test.ts   # Properties 1-5
│   ├── pipeline.property.test.ts     # Property 6
│   ├── audio.property.test.ts        # Property 7
│   └── mood.property.test.ts         # Property 8
├── integration/
│   ├── pipeline-init.test.ts      # Pipeline initialization
│   ├── audio-chain.test.ts        # Audio chain setup
│   ├── export-system.test.ts      # Export flow
│   └── mood-route.test.ts         # API endpoint
└── e2e/
    ├── main-flow.spec.ts          # Upload, preview, export
    ├── responsive.spec.ts         # 360px and 1280px
    ├── accessibility.spec.ts      # Axe checks
    └── keyboard.spec.ts           # Keyboard navigation
```

### Test Data and Fixtures

**Video Files**:
- `test-fixtures/sample-video.mp4` (1920x1080, 5 seconds, 30fps)
- `test-fixtures/short-clip.webm` (640x480, 2 seconds, 24fps)
- `test-fixtures/invalid-format.avi` (for error testing)

**Parameter Fixtures**:
- Pre-defined valid parameter sets spanning the parameter space
- Pre-defined invalid parameter sets (out-of-range, missing fields, wrong types)

**Mood Response Fixtures**:
- Valid AI responses with in-range parameters
- Out-of-range responses (parameters exceeding bounds)
- Malformed JSON responses
- Responses missing required fields

**Shader Compilation Fixtures**:
- Valid shader source strings
- Invalid shader source (syntax errors) for error path testing

### Continuous Integration

**Pipeline**:
1. Run unit tests (fast, runs on every commit)
2. Run property tests (medium speed, 100 iterations per property)
3. Run integration tests (slower, requires headless browser)
4. Run E2E tests (slowest, runs on PR only)
5. Build production bundle and verify no console errors

**Success Criteria**:
- All tests pass
- Code coverage ≥ 80% for unit-testable code (parameter module, validation, utils)
- Zero accessibility violations in Playwright tests
- Build size < 500 KB (gzipped)

**Test Commands**:
```bash
pnpm test:unit           # Vitest unit tests
pnpm test:property       # Vitest property tests (100 runs each)
pnpm test:integration    # Vitest integration tests
pnpm test:e2e            # Playwright E2E tests
pnpm test:all            # Run all test suites
```

### Why Property-Based Testing Is Appropriate Here

This feature is well-suited for property-based testing because:

1. **Parameter validation** is a pure function with well-defined input/output behavior and large input space (20+ parameters, each with numeric ranges)
2. **Universal properties exist**: "all presets validate," "out-of-range values rejected," "valid values round-trip"
3. **Shader uniform setting** and **audio node configuration** are deterministic mappings from parameters to API calls
4. **Testing 100+ random parameter combinations** finds edge cases that manual unit tests miss (boundary values, extreme combinations, numeric precision issues)
5. The core logic (validation, parameter mapping) is **isolated from side effects**, making it testable with generators

Property-based testing does NOT apply to:
- UI rendering (use snapshot/visual regression instead)
- WebGL shader execution on GPU (use integration tests with known inputs/outputs)
- MediaRecorder behavior (browser API, use integration tests)
- Video upload flow (UI interaction, use E2E tests)

---

## Implementation Notes

### Dependencies

**Core**:
- `react@18.3.1` (UI framework)
- `typescript@5.6.3` (strict mode)
- `vite@5.4.11` (build tool)

**Validation**:
- `zod@3.23.8` (schema validation)

**Testing**:
- `vitest@2.1.5` (unit and property tests)
- `@fast-check/vitest@0.1.3` (property-based testing)
- `@playwright/test@1.49.0` (E2E tests)
- `@axe-core/playwright@4.10.2` (accessibility testing)

**Development**:
- `@types/react@18.3.12`
- `@types/node@22.9.0`
- `eslint@9.14.0` (with TypeScript and React plugins)
- `prettier@3.3.3`

All versions pinned exactly (no `^` or `~` ranges).

### File Structure

```
tapebleed/
├── src/
│   ├── core/
│   │   ├── parameters.ts         # Parameter types and constants
│   │   └── validation.ts         # Zod schema
│   ├── rendering/
│   │   ├── TapePipeline.ts       # WebGL2 pipeline
│   │   ├── ShaderPass.ts         # Individual pass wrapper
│   │   └── shaders/
│   │       ├── luma-chroma.frag.glsl
│   │       ├── tracking-error.frag.glsl
│   │       ├── head-switching.frag.glsl
│   │       ├── dropout.frag.glsl
│   │       ├── jitter.frag.glsl
│   │       └── date-stamp.frag.glsl
│   ├── audio/
│   │   └── AudioChain.ts         # Web Audio graph
│   ├── export/
│   │   └── ExportSystem.ts       # MediaRecorder wrapper
│   ├── components/
│   │   ├── TapebleedUI.tsx       # Main UI component
│   │   ├── VideoUpload.tsx
│   │   ├── VideoPreview.tsx
│   │   ├── ParameterControls.tsx
│   │   └── ExportButton.tsx
│   ├── styles/
│   │   ├── tokens.css            # Design tokens
│   │   └── globals.css           # Base styles
│   └── main.tsx                  # Entry point
├── api/
│   └── mood.ts                   # Vercel serverless function
├── tests/
│   ├── unit/
│   ├── property/
│   ├── integration/
│   └── e2e/
├── test-fixtures/
│   ├── sample-video.mp4
│   └── ...
├── public/
│   ├── fonts/
│   └── icons/
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
├── playwright.config.ts
└── README.md
```

### Environment Variables

Documented in `.env.example`:

```bash
# Mood-to-parameters feature (optional)
MOOD_MODEL_BASE_URL=https://api.openai.com/v1
MOOD_MODEL_API_KEY=sk-...
MOOD_MODEL_NAME=gpt-4

# If not set, mood feature is disabled but app works with presets
```

### Build Configuration

**Vite**:
- Target: ES2020
- Output: static site in `dist/`
- Code splitting: separate chunks for rendering, audio, export
- Treeshaking enabled
- Minification: esbuild (fast, sufficient for this project)

**TypeScript**:
- Strict mode enabled
- No implicit `any`
- Exact optional property types
- Path aliases: `@/` → `src/`

**Vercel Deployment**:
- Static site hosted on CDN
- Serverless function at `/api/mood` (Node.js 18 runtime)
- Environment variables configured in Vercel dashboard
- Automatic HTTPS
- Preview deployments for PRs

---

This design document provides the complete blueprint for implementing Tapebleed, including architectural decisions, component interfaces, data models, error handling, testing strategy with property-based testing, and implementation notes. The design ensures type safety, deterministic behavior, and real-time performance while maintaining the haunted VCR aesthetic.