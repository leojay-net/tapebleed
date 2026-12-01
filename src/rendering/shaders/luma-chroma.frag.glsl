#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform float u_lumaGainReduction;
uniform float u_chromaBandwidthMHz;
uniform float u_chromaBleedStrength;
uniform float u_chromaMaxBlurRadius;
uniform float u_chromaMinBlurRadius;
uniform vec2 u_resolution;

in vec2 v_texCoord;
out vec4 fragColor;

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  // Convert RGB to YCbCr (luma and chroma)
  float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  vec3 chroma = color.rgb - vec3(luma);
  
  // Apply luma gain reduction (simulates tape aging)
  luma *= (1.0 - u_lumaGainReduction);
  
  // Horizontal blur for chroma bandwidth limiting.
  // Lower bandwidth = wider blur radius.
  // Map chromaBandwidthMHz (min-max) to blur radius (max-min pixels) via uniforms.
  float normalizedBandwidth = (u_chromaBandwidthMHz - 0.5) / 2.5;
  float blurRadius = mix(u_chromaMaxBlurRadius, u_chromaMinBlurRadius, normalizedBandwidth);
  
  // Simple horizontal box blur for chroma
  vec3 blurredChroma = vec3(0.0);
  float pixelSize = 1.0 / u_resolution.x;
  int sampleCount = 0;
  
  for (float offset = -blurRadius; offset <= blurRadius; offset += 1.0) {
    vec2 sampleUV = uv + vec2(offset * pixelSize, 0.0);
    vec4 sampleColor = texture(u_inputTexture, sampleUV);
    float sampleLuma = dot(sampleColor.rgb, vec3(0.299, 0.587, 0.114));
    blurredChroma += sampleColor.rgb - vec3(sampleLuma);
    sampleCount++;
  }
  blurredChroma /= float(sampleCount);
  
  // Mix original and blurred chroma based on bleed strength
  chroma = mix(chroma, blurredChroma, u_chromaBleedStrength);
  
  // Reconstruct RGB from modified luma and chroma
  fragColor = vec4(vec3(luma) + chroma, color.a);
}
