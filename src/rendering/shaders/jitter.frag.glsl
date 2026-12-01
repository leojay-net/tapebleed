#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_wowFrequencyHz;
uniform float u_wowAmplitudePx;
uniform vec2 u_resolution;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

const float VHS_LINE_COUNT = 240.0;
const float MILLISECONDS_PER_SECOND = 1000.0;
const float TWO_PI = 6.28318;
const float WOW_PHASE_PER_UNIT_HEIGHT = 10.0;
const float LINE_JITTER_FRACTION = 0.25;
const float JITTER_FRAMES_PER_SECOND = 30.0;

float hash(vec2 coordinate) {
  return fract(sin(dot(coordinate, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = v_texCoord;
  float timeInSeconds = u_time / MILLISECONDS_PER_SECOND;

  float wowOffset = sin(timeInSeconds * u_wowFrequencyHz * TWO_PI + uv.y * WOW_PHASE_PER_UNIT_HEIGHT);
  float lineIndex = floor(uv.y * VHS_LINE_COUNT);
  float lineJitter = (hash(vec2(lineIndex, floor(timeInSeconds * JITTER_FRAMES_PER_SECOND))) - 0.5) * 2.0 * LINE_JITTER_FRACTION;

  uv.x += (wowOffset + lineJitter) * u_wowAmplitudePx / u_resolution.x;
  fragColor = texture(u_inputTexture, clamp(uv, 0.0, 1.0));
}
