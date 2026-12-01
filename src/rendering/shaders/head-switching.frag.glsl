#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_headSwitchingNoiseHeight;
uniform float u_headSwitchingNoiseIntensity;
uniform vec2 u_resolution;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  // Calculate pixel Y coordinate
  float pixelY = uv.y * u_resolution.y;
  
  // Head switching noise appears at bottom of frame
  float switchingBandTop = u_resolution.y - u_headSwitchingNoiseHeight;
  
  if (pixelY > switchingBandTop) {
    // Generate time-varying noise
    float noise = fract(sin(dot(uv + u_time * 0.001, vec2(12.9898, 78.233))) * 43758.5453);
    
    // Mix noise with original color
    color.rgb = mix(color.rgb, vec3(noise), u_headSwitchingNoiseIntensity);
  }
  
  fragColor = color;
}
