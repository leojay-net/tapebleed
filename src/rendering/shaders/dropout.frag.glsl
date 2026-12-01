#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_dropoutFrequency;
uniform float u_dropoutSizePx;
uniform int u_dropoutCount;
uniform float u_dropoutSignalLossFactor;
uniform vec2 u_resolution;
uniform float u_randomSeed;

in vec2 v_texCoord;
out vec4 fragColor;

const float VHS_LINE_COUNT = 240.0;
const float STREAK_LENGTH_MINIMUM = 0.4;
const float STREAK_LENGTH_SPAN = 1.6;
const float STREAK_NOISE_MIX = 0.35;

float hash(vec2 coordinate) {
  return fract(sin(dot(coordinate, vec2(12.9898, 78.233))) * 43758.5453);
}

// Oxide shedding shows as short bright horizontal streaks that differ every frame, not as solid blocks.
void main() {
  vec4 color = texture(u_inputTexture, v_texCoord);
  float lineIndex = floor(v_texCoord.y * VHS_LINE_COUNT);

  for (int streakIndex = 0; streakIndex < u_dropoutCount; streakIndex++) {
    float streakSeed = u_randomSeed + float(streakIndex) * 7.31;
    if (hash(vec2(streakSeed, 3.0)) > u_dropoutFrequency) {
      continue;
    }
    float streakLine = floor(hash(vec2(streakSeed, 1.0)) * VHS_LINE_COUNT);
    if (streakLine != lineIndex) {
      continue;
    }
    float streakStart = hash(vec2(streakSeed, 2.0));
    float streakLength = u_dropoutSizePx / u_resolution.x * (STREAK_LENGTH_MINIMUM + STREAK_LENGTH_SPAN * hash(vec2(streakSeed, 4.0)));
    if (v_texCoord.x > streakStart && v_texCoord.x < streakStart + streakLength) {
      float speckle = hash(vec2(v_texCoord.x * u_resolution.x, streakSeed));
      float brightness = (1.0 - u_dropoutSignalLossFactor) + STREAK_NOISE_MIX * speckle;
      color.rgb = mix(color.rgb, vec3(1.0), clamp(brightness + 0.3, 0.0, 1.0));
    }
  }

  fragColor = color;
}
