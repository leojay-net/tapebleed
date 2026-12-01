#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_wowFrequencyHz;
uniform float u_wowAmplitudePx;
uniform vec2 u_resolution;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

void main() {
  vec2 uv = v_texCoord;
  
  // Sine wave varying by vertical position (simulates tape speed variation)
  float timeInSeconds = u_time * 0.001;
  float wowOffset = sin(timeInSeconds * u_wowFrequencyHz * 6.28318 + uv.y * 10.0);
  
  // Convert pixel amplitude to normalized coordinate offset
  wowOffset *= u_wowAmplitudePx / u_resolution.x;
  
  // Apply horizontal offset
  uv.x += wowOffset;
  
  // Clamp to avoid sampling outside texture
  uv.x = clamp(uv.x, 0.0, 1.0);
  
  fragColor = texture(u_inputTexture, uv);
}
