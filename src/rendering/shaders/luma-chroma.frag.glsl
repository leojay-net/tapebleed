#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_lumaGainReduction;
uniform float u_chromaBandwidthMHz;
uniform float u_chromaBleedStrength;
uniform float u_chromaMaxBlurRadius;
uniform float u_chromaMinBlurRadius;
uniform vec2 u_resolution;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

// NTSC VHS resolves about 240 visible lines per field and about 320 luma columns.
const float VHS_LINE_COUNT = 240.0;
const float VHS_LUMA_COLUMNS = 320.0;
const float SCANLINE_DEPTH = 0.22;
const float CHROMA_LAG_FRACTION = 0.35;
const float CONTRAST_LOSS_PER_WEAR = 0.55;
const float BLACK_LIFT_PER_WEAR = 0.12;
const float GRAIN_PER_WEAR = 0.16;
const float MILLISECONDS_PER_SECOND = 1000.0;
const float CHROMA_BANDWIDTH_MINIMUM_MHZ = 0.5;
const float CHROMA_BANDWIDTH_SPAN_MHZ = 2.5;
const int LUMA_TAP_RADIUS = 2;
const vec3 LUMA_WEIGHTS = vec3(0.299, 0.587, 0.114);

float hash(vec2 coordinate) {
  return fract(sin(dot(coordinate, vec2(12.9898, 78.233))) * 43758.5453);
}

float lumaAt(vec2 coordinate) {
  return dot(texture(u_inputTexture, coordinate).rgb, LUMA_WEIGHTS);
}

void main() {
  float lineIndex = floor(v_texCoord.y * VHS_LINE_COUNT);
  vec2 uv = vec2(v_texCoord.x, (lineIndex + 0.5) / VHS_LINE_COUNT);

  float lumaSpreadPixels = u_resolution.x / VHS_LUMA_COLUMNS;
  float luma = 0.0;
  for (int tap = -LUMA_TAP_RADIUS; tap <= LUMA_TAP_RADIUS; tap++) {
    luma += lumaAt(uv + vec2(float(tap) * lumaSpreadPixels * 0.5 / u_resolution.x, 0.0));
  }
  luma /= float(2 * LUMA_TAP_RADIUS + 1);

  float normalizedBandwidth = (u_chromaBandwidthMHz - CHROMA_BANDWIDTH_MINIMUM_MHZ) / CHROMA_BANDWIDTH_SPAN_MHZ;
  float blurRadius = mix(u_chromaMaxBlurRadius, u_chromaMinBlurRadius, normalizedBandwidth);
  float pixelWidth = 1.0 / u_resolution.x;

  vec3 smearedChroma = vec3(0.0);
  float sampleCount = 0.0;
  for (float offset = -blurRadius * CHROMA_LAG_FRACTION; offset <= blurRadius; offset += 1.0) {
    vec3 sampleColor = texture(u_inputTexture, uv + vec2(offset * pixelWidth, 0.0)).rgb;
    smearedChroma += sampleColor - vec3(dot(sampleColor, LUMA_WEIGHTS));
    sampleCount += 1.0;
  }
  smearedChroma /= sampleCount;

  vec3 sharpColor = texture(u_inputTexture, uv).rgb;
  vec3 sharpChroma = sharpColor - vec3(dot(sharpColor, LUMA_WEIGHTS));
  vec3 chroma = mix(sharpChroma, smearedChroma, u_chromaBleedStrength);

  float wear = u_lumaGainReduction;
  luma = (luma - 0.5) * (1.0 - wear * CONTRAST_LOSS_PER_WEAR) + 0.5 + wear * BLACK_LIFT_PER_WEAR;

  float grainSeed = floor(u_time / MILLISECONDS_PER_SECOND * 30.0);
  float grain = (hash(vec2(v_texCoord.x * u_resolution.x, lineIndex) + grainSeed) - 0.5) * GRAIN_PER_WEAR * (0.25 + wear);

  float scanline = 1.0 - SCANLINE_DEPTH * step(0.5, fract(v_texCoord.y * VHS_LINE_COUNT));
  vec3 color = (vec3(luma + grain) + chroma) * scanline;
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
