#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_trackingErrorStrength;
uniform float u_trackingJitterHz;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

void main() {
  vec2 uv = v_texCoord;
  
  // Low-frequency sine wave for tracking drift
  float timeInSeconds = u_time * 0.001;
  float drift = sin(timeInSeconds * u_trackingJitterHz * 6.28318) * u_trackingErrorStrength;
  
  // High-frequency noise for jitter
  float jitterSeed = timeInSeconds * 100.0;
  float jitter = (fract(sin(jitterSeed) * 43758.5453) - 0.5) * 0.1 * u_trackingErrorStrength;
  
  // Offset varies by horizontal position (tracking error is not uniform across scanlines)
  float offset = (drift + jitter) * 0.05 * uv.x;
  
  // Apply vertical offset
  uv.y += offset;
  
  // Clamp to avoid sampling outside texture
  uv.y = clamp(uv.y, 0.0, 1.0);
  
  fragColor = texture(u_inputTexture, uv);
}
