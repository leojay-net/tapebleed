#version 300 es
precision highp float;

uniform sampler2D u_inputTexture;
uniform sampler2D u_fontTexture;
uniform bool u_dateStampEnabled;
uniform vec2 u_dateStampPosition;
uniform float u_dateStampOpacity;
uniform vec2 u_dateStampSize;

in vec2 v_texCoord;
out vec4 fragColor;

void main() {
  vec2 uv = v_texCoord;
  vec4 color = texture(u_inputTexture, uv);
  
  if (u_dateStampEnabled) {
    // Calculate date stamp bounds
    vec2 stampMin = u_dateStampPosition;
    vec2 stampMax = u_dateStampPosition + u_dateStampSize;
    
    // Check if pixel is within date stamp region
    if (uv.x >= stampMin.x && uv.x <= stampMax.x &&
        uv.y >= stampMin.y && uv.y <= stampMax.y) {
      // Calculate UV coordinates within the stamp texture
      vec2 fontUV = (uv - stampMin) / u_dateStampSize;
      
      // Sample font texture
      vec4 textColor = texture(u_fontTexture, fontUV);
      
      // Blend text with background using text alpha and stamp opacity
      float alpha = textColor.a * u_dateStampOpacity;
      color.rgb = mix(color.rgb, textColor.rgb, alpha);
    }
  }
  
  fragColor = color;
}
