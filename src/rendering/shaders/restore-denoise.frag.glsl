#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform sampler2D u_historyTexture;
uniform vec2 u_texelSize;
uniform float u_noiseReduction;
uniform float u_hasHistory;

in vec2 v_texCoord;
out vec4 fragColor;

const vec3 LUMA_WEIGHTS = vec3(0.299, 0.587, 0.114);
const float SPATIAL_EDGE_SENSITIVITY = 11.0;
const int NEIGHBOUR_RADIUS = 2;
const float MAXIMUM_TEMPORAL_BLEND = 0.8;
const float MOTION_LOWER_BOUND = 0.04;
const float MOTION_UPPER_BOUND = 0.16;

// Averages only neighbours that look like the centre pixel, so edges stay sharp while grain flattens.
vec3 edgePreservingBlur(vec2 uv, vec3 centre) {
  vec3 weightedSum = centre;
  float totalWeight = 1.0;
  for (int rowOffset = -NEIGHBOUR_RADIUS; rowOffset <= NEIGHBOUR_RADIUS; rowOffset++) {
    for (int columnOffset = -NEIGHBOUR_RADIUS; columnOffset <= NEIGHBOUR_RADIUS; columnOffset++) {
      if (rowOffset == 0 && columnOffset == 0) {
        continue;
      }
      vec3 neighbour = texture(u_inputTexture, uv + vec2(float(columnOffset), float(rowOffset)) * u_texelSize).rgb;
      float difference = dot(abs(neighbour - centre), LUMA_WEIGHTS);
      float weight = exp(-difference * difference * SPATIAL_EDGE_SENSITIVITY * SPATIAL_EDGE_SENSITIVITY);
      weightedSum += neighbour * weight;
      totalWeight += weight;
    }
  }
  return weightedSum / totalWeight;
}

void main() {
  vec3 centre = texture(u_inputTexture, v_texCoord).rgb;
  vec3 spatial = mix(centre, edgePreservingBlur(v_texCoord, centre), u_noiseReduction);

  vec3 previous = texture(u_historyTexture, v_texCoord).rgb;
  float motion = dot(abs(centre - previous), LUMA_WEIGHTS);
  float stillness = 1.0 - smoothstep(MOTION_LOWER_BOUND, MOTION_UPPER_BOUND, motion);
  float temporalBlend = u_noiseReduction * MAXIMUM_TEMPORAL_BLEND * stillness * u_hasHistory;

  fragColor = vec4(mix(spatial, previous, temporalBlend), 1.0);
}
