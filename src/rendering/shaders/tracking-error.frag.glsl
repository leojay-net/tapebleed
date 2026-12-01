#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_trackingErrorStrength;
uniform float u_trackingJitterHz;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

const float VHS_LINE_COUNT = 240.0;
const float MILLISECONDS_PER_SECOND = 1000.0;
const float TWO_PI = 6.28318;
const float BAND_HEIGHT = 0.12;
const float BAND_SCROLL_SPEED = 0.18;
const float BAND_MAXIMUM_SHIFT = 0.12;
const float BAND_LINE_CHAOS = 0.35;
const float VERTICAL_ROLL_MAXIMUM = 0.012;

float hash(vec2 coordinate) {
  return fract(sin(dot(coordinate, vec2(12.9898, 78.233))) * 43758.5453);
}

// A tracking error is a band that crawls up the picture and drags its lines sideways, wobbling the whole frame a little.
void main() {
  float timeInSeconds = u_time / MILLISECONDS_PER_SECOND;
  vec2 uv = v_texCoord;

  float bandCentre = fract(timeInSeconds * BAND_SCROLL_SPEED * (0.5 + u_trackingJitterHz / 8.0));
  float distanceFromBand = abs(uv.y - bandCentre);
  float insideBand = 1.0 - smoothstep(0.0, BAND_HEIGHT, distanceFromBand);

  float lineIndex = floor(uv.y * VHS_LINE_COUNT);
  float lineNoise = hash(vec2(lineIndex, floor(timeInSeconds * 30.0))) - 0.5;
  float bandShift = (sin(uv.y * 40.0 + timeInSeconds * 6.0) + lineNoise * BAND_LINE_CHAOS * 2.0) * BAND_MAXIMUM_SHIFT;
  uv.x += bandShift * insideBand * u_trackingErrorStrength;

  uv.y += sin(timeInSeconds * u_trackingJitterHz * TWO_PI) * VERTICAL_ROLL_MAXIMUM * u_trackingErrorStrength;
  fragColor = texture(u_inputTexture, clamp(uv, 0.0, 1.0));
}
