import { ShaderPass, type PipelineError, type PipelineResult } from './ShaderPass';
import {
  LUMA_CHROMA_SHADER,
  TRACKING_ERROR_SHADER,
  HEAD_SWITCHING_SHADER,
  DROPOUT_SHADER,
  JITTER_SHADER,
  DATE_STAMP_SHADER,
  SHADER_UNIFORMS,
} from './shaders';
import type { TapeParameters } from '../core/parameters';
import {
  CHROMA_MAX_BLUR_RADIUS,
  CHROMA_MIN_BLUR_RADIUS,
  DROPOUT_SIGNAL_LOSS_FACTOR,
} from '../core/parameters';

export type { PipelineError, PipelineResult };

export class TapePipeline {
  private gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement;
  private videoElement: HTMLVideoElement;
  private passes: ShaderPass[] = [];
  private framebuffers: [WebGLFramebuffer, WebGLFramebuffer];
  private textures: [WebGLTexture, WebGLTexture];
  private videoTexture: WebGLTexture;
  private currentParameters: TapeParameters | null = null;
  private fontTexture: WebGLTexture | null = null;

  private constructor(
    canvas: HTMLCanvasElement,
    videoElement: HTMLVideoElement,
    gl: WebGL2RenderingContext,
    framebuffers: [WebGLFramebuffer, WebGLFramebuffer],
    textures: [WebGLTexture, WebGLTexture],
    videoTexture: WebGLTexture
  ) {
    this.canvas = canvas;
    this.videoElement = videoElement;
    this.gl = gl;
    this.framebuffers = framebuffers;
    this.textures = textures;
    this.videoTexture = videoTexture;
  }

  static create(
    canvas: HTMLCanvasElement,
    videoElement: HTMLVideoElement
  ): PipelineResult<TapePipeline> {
    // Check WebGL2 availability
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      return {
        success: false,
        error: { type: 'WebGL2NotAvailable' },
      };
    }

    // Set canvas size to match video dimensions
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);

    // Create ping-pong framebuffers and textures
    const framebuffer1 = gl.createFramebuffer();
    const framebuffer2 = gl.createFramebuffer();
    if (!framebuffer1 || !framebuffer2) {
      return {
        success: false,
        error: {
          type: 'TextureUploadFailed',
          reason: 'Failed to create framebuffers',
        },
      };
    }

    const texture1 = gl.createTexture();
    const texture2 = gl.createTexture();
    if (!texture1 || !texture2) {
      return {
        success: false,
        error: {
          type: 'TextureUploadFailed',
          reason: 'Failed to create textures',
        },
      };
    }

    // Configure texture 1
    gl.bindTexture(gl.TEXTURE_2D, texture1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      canvas.width,
      canvas.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // Configure texture 2
    gl.bindTexture(gl.TEXTURE_2D, texture2);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      canvas.width,
      canvas.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // Attach textures to framebuffers
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer1);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture1,
      0
    );

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer2);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture2,
      0
    );

    // Create video texture
    const videoTexture = gl.createTexture();
    if (!videoTexture) {
      return {
        success: false,
        error: {
          type: 'TextureUploadFailed',
          reason: 'Failed to create video texture',
        },
      };
    }

    gl.bindTexture(gl.TEXTURE_2D, videoTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const pipeline = new TapePipeline(
      canvas,
      videoElement,
      gl,
      [framebuffer1, framebuffer2],
      [texture1, texture2],
      videoTexture
    );

    // Compile shader passes in fixed order
    const compileResult = pipeline.compilePasses();
    if (!compileResult.success) {
      return compileResult;
    }

    return { success: true, value: pipeline };
  }

  private compilePasses(): PipelineResult<void> {
    const passConfigs = [
      { name: 'Luma_Chroma', shader: LUMA_CHROMA_SHADER, uniforms: SHADER_UNIFORMS.LUMA_CHROMA },
      { name: 'Tracking_Error', shader: TRACKING_ERROR_SHADER, uniforms: SHADER_UNIFORMS.TRACKING_ERROR },
      { name: 'Head_Switching', shader: HEAD_SWITCHING_SHADER, uniforms: SHADER_UNIFORMS.HEAD_SWITCHING },
      { name: 'Dropout', shader: DROPOUT_SHADER, uniforms: SHADER_UNIFORMS.DROPOUT },
      { name: 'Jitter', shader: JITTER_SHADER, uniforms: SHADER_UNIFORMS.JITTER },
      { name: 'Date_Stamp', shader: DATE_STAMP_SHADER, uniforms: SHADER_UNIFORMS.DATE_STAMP },
    ];

    for (const config of passConfigs) {
      const pass = new ShaderPass(
        this.gl,
        config.shader,
        [...config.uniforms],
        config.name
      );

      const compileResult = pass.compile();
      if (!compileResult.success) {
        return compileResult;
      }

      this.passes.push(pass);
    }

    return { success: true, value: undefined };
  }

  getPassOrder(): string[] {
    return [
      'Luma_Chroma',
      'Tracking_Error',
      'Head_Switching',
      'Dropout',
      'Jitter',
      'Date_Stamp',
    ];
  }

  updateParameters(params: TapeParameters): void {
    this.currentParameters = params;

    // Update Luma_Chroma pass
    if (this.passes[0]) {
      this.passes[0].setUniforms({
        u_lumaGainReduction: params.lumaGainReduction,
        u_chromaBandwidthMHz: params.chromaBandwidthMHz,
        u_chromaBleedStrength: params.chromaBleedStrength,
        u_chromaMaxBlurRadius: CHROMA_MAX_BLUR_RADIUS,
        u_chromaMinBlurRadius: CHROMA_MIN_BLUR_RADIUS,
      });
    }

    // Update Tracking_Error pass
    if (this.passes[1]) {
      this.passes[1].setUniforms({
        u_trackingErrorStrength: params.trackingErrorStrength,
        u_trackingJitterHz: params.trackingJitterHz,
      });
    }

    // Update Head_Switching pass
    if (this.passes[2]) {
      this.passes[2].setUniforms({
        u_headSwitchingNoiseHeight: params.headSwitchingNoiseHeight,
        u_headSwitchingNoiseIntensity: params.headSwitchingNoiseIntensity,
      });
    }

    // Update Dropout pass
    if (this.passes[3]) {
      this.passes[3].setUniforms({
        u_dropoutFrequency: params.dropoutFrequency,
        u_dropoutSizePx: params.dropoutSizePx,
        u_dropoutCount: params.dropoutCount,
        u_dropoutSignalLossFactor: DROPOUT_SIGNAL_LOSS_FACTOR,
      });
    }

    // Update Jitter pass
    if (this.passes[4]) {
      this.passes[4].setUniforms({
        u_wowFrequencyHz: params.wowFrequencyHz,
        u_wowAmplitudePx: params.wowAmplitudePx,
      });
    }

    // Update Date_Stamp pass
    if (this.passes[5]) {
      this.passes[5].setUniforms({
        u_dateStampEnabled: params.dateStampEnabled,
        u_dateStampOpacity: params.dateStampOpacity,
      });
    }

    // Update font texture if date stamp text changed
    if (params.dateStampEnabled) {
      this.updateDateStampTexture(params.dateStampText);
    }
  }

  private updateDateStampTexture(text: string): void {
    // Create a canvas to render the date stamp text
    const textCanvas = document.createElement('canvas');
    const ctx = textCanvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size for text rendering
    textCanvas.width = 512;
    textCanvas.height = 64;

    // Style the text to look like VCR date stamp
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, textCanvas.width, textCanvas.height);
    
    ctx.font = 'bold 32px monospace';
    ctx.fillStyle = '#FFFF00';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 10, textCanvas.height / 2);

    // Upload to WebGL texture
    if (!this.fontTexture) {
      this.fontTexture = this.gl.createTexture();
    }

    if (this.fontTexture) {
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.fontTexture);
      this.gl.texImage2D(
        this.gl.TEXTURE_2D,
        0,
        this.gl.RGBA,
        this.gl.RGBA,
        this.gl.UNSIGNED_BYTE,
        textCanvas
      );
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
    }
  }

  renderFrame(timeMs: number): void {
    const gl = this.gl;

    // Upload video frame to texture
    gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.videoElement
    );

    // Start with video texture as input
    let inputTexture = this.videoTexture;
    let outputFbIndex = 0;

    // Execute passes in ping-pong pattern
    for (let i = 0; i < this.passes.length; i++) {
      const pass = this.passes[i];
      if (!pass) continue;
      
      const isLastPass = i === this.passes.length - 1;

      // Set common uniforms
      pass.setUniforms({
        u_resolution: this.canvas.width,
        u_time: timeMs,
        u_randomSeed: Math.random() * 1000,
      });

      // Set pass-specific uniforms for Date_Stamp
      if (i === 5 && this.fontTexture && this.currentParameters) {
        // Bind font texture to texture unit 1
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.fontTexture);
        
        const program = (pass as any).program;
        if (program) {
          gl.useProgram(program);
          const fontTexLocation = gl.getUniformLocation(program, 'u_fontTexture');
          if (fontTexLocation) {
            gl.uniform1i(fontTexLocation, 1);
          }
          const posLocation = gl.getUniformLocation(program, 'u_dateStampPosition');
          if (posLocation) {
            gl.uniform2f(
              posLocation,
              this.currentParameters.dateStampPositionX,
              this.currentParameters.dateStampPositionY
            );
          }
          const sizeLocation = gl.getUniformLocation(program, 'u_dateStampSize');
          if (sizeLocation) {
            gl.uniform2f(sizeLocation, 0.4, 0.05);
          }
        }
      }

      // Render to output framebuffer (or canvas for last pass)
      const outputFb = isLastPass ? null : this.framebuffers[outputFbIndex];
      if (outputFb !== undefined) {
        pass.render(inputTexture, outputFb);
      }

      // Swap for next pass
      if (!isLastPass) {
        const nextTexture = this.textures[outputFbIndex];
        if (nextTexture) {
          inputTexture = nextTexture;
        }
        outputFbIndex = 1 - outputFbIndex;
      }
    }
  }

  dispose(): void {
    for (const pass of this.passes) {
      pass.dispose();
    }
    this.passes = [];

    const gl = this.gl;
    
    for (const fb of this.framebuffers) {
      gl.deleteFramebuffer(fb);
    }
    
    for (const tex of this.textures) {
      gl.deleteTexture(tex);
    }
    
    gl.deleteTexture(this.videoTexture);
    
    if (this.fontTexture) {
      gl.deleteTexture(this.fontTexture);
    }
  }
}
