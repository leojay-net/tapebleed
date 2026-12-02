#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform vec2 u_texelSize;
uniform float u_cropFraction;
uniform float u_dropoutRepair;
uniform vec3 u_channelBlackPoint;
uniform vec3 u_channelWhitePoint;

in vec2 v_texCoord;
out vec4 fragColor;

const vec3 LUMA_WEIGHTS = vec3(0.299, 0.587, 0.114);
const float DROPOUT_BRIGHTNESS_THRESHOLD = 0.22;
const float NEIGHBOUR_AGREEMENT_RATIO = 0.5;
const float STREAK_REFERENCE_LINE_OFFSET = 2.0;
const float MINIMUM_LEVEL_SPAN = 0.2;

// A dropout streak is at most two lines tall, so the lines two above and two below are clean references.
vec3 repairDropout(vec2 uv, vec3 color) {
  vec3 above = texture(u_inputTexture, uv + vec2(0.0, u_texelSize.y * STREAK_REFERENCE_LINE_OFFSET)).rgb;
  vec3 below = texture(u_inputTexture, uv - vec2(0.0, u_texelSize.y * STREAK_REFERENCE_LINE_OFFSET)).rgb;
  float aboveLuma = dot(above, LUMA_WEIGHTS);
  float belowLuma = dot(below, LUMA_WEIGHTS);
  float referenceLuma = (aboveLuma + belowLuma) * 0.5;
  float deviation = abs(dot(color, LUMA_WEIGHTS) - referenceLuma);
  bool referencesAgree = abs(aboveLuma - belowLuma) < deviation * NEIGHBOUR_AGREEMENT_RATIO;
  if (deviation > DROPOUT_BRIGHTNESS_THRESHOLD && referencesAgree) {
    return mix(color, (above + below) * 0.5, u_dropoutRepair);
  }
  return color;
}

void main() {
  vec2 uv = vec2(v_texCoord.x, u_cropFraction + v_texCoord.y * (1.0 - u_cropFraction));
  vec3 color = texture(u_inputTexture, uv).rgb;
  color = repairDropout(uv, color);
  color = (color - u_channelBlackPoint) / max(u_channelWhitePoint - u_channelBlackPoint, vec3(MINIMUM_LEVEL_SPAN));
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
