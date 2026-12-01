#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_dropoutFrequency;
uniform float u_dropoutSizePx;
uniform int u_dropoutCount;
uniform vec2 u_resolution;
uniform float u_randomSeed;

in vec2 v_texCoord;
out vec4 fragColor;

// Pseudo-random generator seeded by position and seed
float random(vec2 st, float seed) {
  return fract(sin(dot(st + seed, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  // Check if this pixel falls in any dropout region
  for (int i = 0; i < u_dropoutCount; i++) {
    float seed = u_randomSeed + float(i);
    
    // Random dropout center (normalized coordinates)
    vec2 dropoutCenter = vec2(
      random(vec2(seed, 0.0), seed),
      random(vec2(seed, 1.0), seed)
    );
    
    // Convert dropout size from pixels to normalized coordinates
    vec2 dropoutSize = vec2(u_dropoutSizePx) / u_resolution;
    
    // Check if pixel is inside dropout rectangle
    vec2 delta = abs(uv - dropoutCenter);
    if (delta.x < dropoutSize.x * 0.5 && delta.y < dropoutSize.y * 0.5) {
      // Replace with darkened color (simulates signal loss)
      color.rgb *= 0.3;
    }
  }
  
  fragColor = color;
}
