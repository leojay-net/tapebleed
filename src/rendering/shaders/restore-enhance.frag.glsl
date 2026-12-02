#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform sampler2D u_originalTexture;
uniform float u_comparePosition;
uniform float u_cropFraction;
uniform vec2 u_texelSize;
uniform float u_sharpness;
uniform float u_chromaShiftTexels;

in vec2 v_texCoord;
out vec4 fragColor;

const vec3 LUMA_WEIGHTS = vec3(0.299, 0.587, 0.114);
const float LUMA_SHARPEN_GAIN = 3.2;
const float LUMA_SHARPEN_REACH_TEXELS = 1.6;
const float CLARITY_REACH_TEXELS = 9.0;
const float CLARITY_GAIN = 0.9;
const float CONTRAST_CURVE_STRENGTH = 0.35;
const float CHROMA_SHARPEN_GAIN = 1.8;
const float CHROMA_BLUR_REACH_TEXELS = 3.0;
const float SATURATION_RECOVERY = 0.2;
const float DIVIDER_HALF_WIDTH = 0.0015;
const vec3 DIVIDER_COLOR = vec3(1.0, 0.7, 0.28);

vec3 colorAt(vec2 uv) {
  return texture(u_inputTexture, uv).rgb;
}

vec3 chromaAt(vec2 uv) {
  vec3 color = colorAt(uv);
  return color - vec3(dot(color, LUMA_WEIGHTS));
}

// Tape records colour late, so colour is read from slightly to the right and then tightened along edges.
void main() {
  vec2 uv = v_texCoord;
  if (u_comparePosition > 0.0) {
    if (abs(uv.x - u_comparePosition) < DIVIDER_HALF_WIDTH) {
      fragColor = vec4(DIVIDER_COLOR, 1.0);
      return;
    }
    if (uv.x < u_comparePosition) {
      vec2 originalUv = vec2(uv.x, u_cropFraction + uv.y * (1.0 - u_cropFraction));
      fragColor = vec4(texture(u_originalTexture, originalUv).rgb, 1.0);
      return;
    }
  }

  vec2 horizontalStep = vec2(u_texelSize.x, 0.0);
  vec2 verticalStep = vec2(0.0, u_texelSize.y);

  float luma = dot(colorAt(uv), LUMA_WEIGHTS);
  vec2 sharpReach = horizontalStep * LUMA_SHARPEN_REACH_TEXELS;
  vec2 sharpReachVertical = verticalStep * LUMA_SHARPEN_REACH_TEXELS;
  float lumaBlur = 0.25 * (
    dot(colorAt(uv + sharpReach), LUMA_WEIGHTS) + dot(colorAt(uv - sharpReach), LUMA_WEIGHTS) +
    dot(colorAt(uv + sharpReachVertical), LUMA_WEIGHTS) + dot(colorAt(uv - sharpReachVertical), LUMA_WEIGHTS));
  vec2 clarityReach = horizontalStep * CLARITY_REACH_TEXELS;
  vec2 clarityReachVertical = verticalStep * CLARITY_REACH_TEXELS;
  float broadBlur = 0.25 * (
    dot(colorAt(uv + clarityReach), LUMA_WEIGHTS) + dot(colorAt(uv - clarityReach), LUMA_WEIGHTS) +
    dot(colorAt(uv + clarityReachVertical), LUMA_WEIGHTS) + dot(colorAt(uv - clarityReachVertical), LUMA_WEIGHTS));
  float sharpLuma = luma + (luma - lumaBlur) * LUMA_SHARPEN_GAIN * u_sharpness
    + (luma - broadBlur) * CLARITY_GAIN * u_sharpness;
  float curved = smoothstep(0.0, 1.0, clamp(sharpLuma, 0.0, 1.0));
  sharpLuma = mix(sharpLuma, curved, CONTRAST_CURVE_STRENGTH * u_sharpness);

  vec2 chromaUv = uv + horizontalStep * u_chromaShiftTexels;
  vec3 chroma = chromaAt(chromaUv);
  vec3 chromaBlur = 0.5 * (
    chromaAt(chromaUv + horizontalStep * CHROMA_BLUR_REACH_TEXELS) +
    chromaAt(chromaUv - horizontalStep * CHROMA_BLUR_REACH_TEXELS));
  vec3 sharpChroma = chroma + (chroma - chromaBlur) * CHROMA_SHARPEN_GAIN * u_sharpness;
  sharpChroma *= 1.0 + SATURATION_RECOVERY * u_sharpness;

  fragColor = vec4(clamp(vec3(sharpLuma) + sharpChroma, 0.0, 1.0), 1.0);
}
