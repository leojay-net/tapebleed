import { ShaderPass, type PipelineResult } from './ShaderPass';
import {
  RESTORE_REPAIR_SHADER,
  RESTORE_DENOISE_SHADER,
  RESTORE_ENHANCE_SHADER,
  RESTORE_SHADER_UNIFORMS,
} from './shaders';
import type { FramePipeline } from './FramePipeline';
import {
  blendCorrection,
  computeColorCorrection,
  smoothCorrection,
  NEUTRAL_COLOR_CORRECTION,
  type ColorCorrection,
} from '../restore/colorStatistics';
import { clampRestoreSettings, type RestoreSettings } from '../restore/restoreSettings';

const UPSCALE_FACTOR = 2;
const MAXIMUM_OUTPUT_WIDTH = 1920;
const STATISTICS_WIDTH = 64;
const STATISTICS_HEIGHT = 48;
const STATISTICS_IGNORED_BOTTOM_FRACTION = 0.1;
const STATISTICS_INTERVAL_FRAMES = 10;
const CORRECTION_SMOOTHING_FACTOR = 0.2;
const HISTORY_TEXTURE_UNIT = 1;
const ORIGINAL_TEXTURE_UNIT = 1;

interface RenderTarget {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
}

export class RestorePipeline implements FramePipeline {
  private readonly gl: WebGL2RenderingContext;
  private readonly canvas: HTMLCanvasElement;
  private readonly videoElement: HTMLVideoElement;
  private readonly videoTexture: WebGLTexture;
  private readonly repairTarget: RenderTarget;
  private readonly historyTargets: [RenderTarget, RenderTarget];
  private readonly repairPass: ShaderPass;
  private readonly denoisePass: ShaderPass;
  private readonly enhancePass: ShaderPass;
  private readonly statisticsContext: CanvasRenderingContext2D;
  private readonly sourceWidth: number;
  private readonly sourceHeight: number;
  private settings: RestoreSettings;
  private measuredCorrection: ColorCorrection = NEUTRAL_COLOR_CORRECTION;
  private appliedCorrection: ColorCorrection = NEUTRAL_COLOR_CORRECTION;
  private frameCount = 0;
  private historyWriteIndex = 0;

  private constructor(parts: {
    gl: WebGL2RenderingContext;
    canvas: HTMLCanvasElement;
    videoElement: HTMLVideoElement;
    videoTexture: WebGLTexture;
    repairTarget: RenderTarget;
    historyTargets: [RenderTarget, RenderTarget];
    repairPass: ShaderPass;
    denoisePass: ShaderPass;
    enhancePass: ShaderPass;
    statisticsContext: CanvasRenderingContext2D;
    settings: RestoreSettings;
  }) {
    this.gl = parts.gl;
    this.canvas = parts.canvas;
    this.videoElement = parts.videoElement;
    this.videoTexture = parts.videoTexture;
    this.repairTarget = parts.repairTarget;
    this.historyTargets = parts.historyTargets;
    this.repairPass = parts.repairPass;
    this.denoisePass = parts.denoisePass;
    this.enhancePass = parts.enhancePass;
    this.statisticsContext = parts.statisticsContext;
    this.settings = parts.settings;
    this.sourceWidth = parts.videoElement.videoWidth;
    this.sourceHeight = parts.videoElement.videoHeight;
  }

  static create(
    canvas: HTMLCanvasElement,
    videoElement: HTMLVideoElement,
    initialSettings: RestoreSettings
  ): PipelineResult<RestorePipeline> {
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      return { success: false, error: { type: 'WebGL2NotAvailable' } };
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const sourceWidth = videoElement.videoWidth;
    const sourceHeight = videoElement.videoHeight;
    const outputWidth = Math.min(MAXIMUM_OUTPUT_WIDTH, sourceWidth * UPSCALE_FACTOR);
    canvas.width = outputWidth;
    canvas.height = Math.round((outputWidth * sourceHeight) / sourceWidth);

    const statisticsCanvas = document.createElement('canvas');
    statisticsCanvas.width = STATISTICS_WIDTH;
    statisticsCanvas.height = STATISTICS_HEIGHT;
    const statisticsContext = statisticsCanvas.getContext('2d', { willReadFrequently: true });
    if (!statisticsContext) {
      return { success: false, error: { type: 'TextureUploadFailed', reason: 'Statistics canvas unavailable' } };
    }

    const videoTexture = createTexture(gl, 0, 0);
    const repairTarget = createRenderTarget(gl, sourceWidth, sourceHeight);
    const firstHistory = createRenderTarget(gl, sourceWidth, sourceHeight);
    const secondHistory = createRenderTarget(gl, sourceWidth, sourceHeight);
    if (!videoTexture || !repairTarget || !firstHistory || !secondHistory) {
      return { success: false, error: { type: 'TextureUploadFailed', reason: 'Failed to create render targets' } };
    }

    const repairPass = new ShaderPass(gl, RESTORE_REPAIR_SHADER, [...RESTORE_SHADER_UNIFORMS.REPAIR], 'Restore_Repair');
    const denoisePass = new ShaderPass(gl, RESTORE_DENOISE_SHADER, [...RESTORE_SHADER_UNIFORMS.DENOISE], 'Restore_Denoise');
    const enhancePass = new ShaderPass(gl, RESTORE_ENHANCE_SHADER, [...RESTORE_SHADER_UNIFORMS.ENHANCE], 'Restore_Enhance');
    for (const pass of [repairPass, denoisePass, enhancePass]) {
      const compileResult = pass.compile();
      if (!compileResult.success) {
        return compileResult;
      }
    }

    const pipeline = new RestorePipeline({
      gl,
      canvas,
      videoElement,
      videoTexture,
      repairTarget,
      historyTargets: [firstHistory, secondHistory],
      repairPass,
      denoisePass,
      enhancePass,
      statisticsContext,
      settings: clampRestoreSettings(initialSettings),
    });
    return { success: true, value: pipeline };
  }

  updateSettings(settings: RestoreSettings): void {
    this.settings = clampRestoreSettings(settings);
  }

  renderFrame(): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.videoElement);

    this.refreshColorStatistics();
    const sourceViewport: [number, number] = [this.sourceWidth, this.sourceHeight];
    const sourceTexelSize: [number, number] = [1 / this.sourceWidth, 1 / this.sourceHeight];
    const correction = blendCorrection(this.appliedCorrection, this.settings.colorCorrection);

    this.repairPass.setUniforms({
      u_texelSize: sourceTexelSize,
      u_cropFraction: this.settings.cropBottomLines / this.sourceHeight,
      u_dropoutRepair: this.settings.dropoutRepair,
      u_channelGain: [...correction.channelGain],
      u_blackPoint: correction.blackPoint,
      u_whitePoint: correction.whitePoint,
    });
    this.repairPass.render(this.videoTexture, this.repairTarget.framebuffer, sourceViewport);

    const previousHistory = this.historyTargets[1 - this.historyWriteIndex];
    const currentHistory = this.historyTargets[this.historyWriteIndex];
    if (!previousHistory || !currentHistory) {
      return;
    }
    gl.activeTexture(gl.TEXTURE0 + HISTORY_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, previousHistory.texture);
    gl.activeTexture(gl.TEXTURE0);
    this.denoisePass.setUniforms({
      u_historyTexture: HISTORY_TEXTURE_UNIT,
      u_texelSize: sourceTexelSize,
      u_noiseReduction: this.settings.noiseReduction,
      u_hasHistory: this.frameCount > 0 ? 1 : 0,
    });
    this.denoisePass.render(this.repairTarget.texture, currentHistory.framebuffer, sourceViewport);

    gl.activeTexture(gl.TEXTURE0 + ORIGINAL_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
    gl.activeTexture(gl.TEXTURE0);
    this.enhancePass.setUniforms({
      u_originalTexture: ORIGINAL_TEXTURE_UNIT,
      u_comparePosition: this.settings.comparePosition,
      u_cropFraction: this.settings.cropBottomLines / this.sourceHeight,
      u_texelSize: sourceTexelSize,
      u_sharpness: this.settings.sharpness,
      u_chromaShiftTexels: this.settings.chromaShiftTexels,
    });
    this.enhancePass.render(currentHistory.texture, null, [this.canvas.width, this.canvas.height]);

    this.historyWriteIndex = 1 - this.historyWriteIndex;
    this.frameCount += 1;
  }

  dispose(): void {
    const gl = this.gl;
    for (const pass of [this.repairPass, this.denoisePass, this.enhancePass]) {
      pass.dispose();
    }
    for (const target of [this.repairTarget, ...this.historyTargets]) {
      gl.deleteFramebuffer(target.framebuffer);
      gl.deleteTexture(target.texture);
    }
    gl.deleteTexture(this.videoTexture);
  }

  private refreshColorStatistics(): void {
    if (this.frameCount % STATISTICS_INTERVAL_FRAMES === 0) {
      this.statisticsContext.drawImage(this.videoElement, 0, 0, STATISTICS_WIDTH, STATISTICS_HEIGHT);
      const usableRows = Math.floor(STATISTICS_HEIGHT * (1 - STATISTICS_IGNORED_BOTTOM_FRACTION));
      const imageData = this.statisticsContext.getImageData(0, 0, STATISTICS_WIDTH, STATISTICS_HEIGHT);
      this.measuredCorrection = computeColorCorrection(imageData.data, usableRows * STATISTICS_WIDTH);
    }
    const smoothing = this.frameCount === 0 ? 1 : CORRECTION_SMOOTHING_FACTOR;
    this.appliedCorrection = smoothCorrection(this.appliedCorrection, this.measuredCorrection, smoothing);
  }
}

function createTexture(gl: WebGL2RenderingContext, width: number, height: number): WebGLTexture | null {
  const texture = gl.createTexture();
  if (!texture) {
    return null;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (width > 0 && height > 0) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function createRenderTarget(gl: WebGL2RenderingContext, width: number, height: number): RenderTarget | null {
  const texture = createTexture(gl, width, height);
  const framebuffer = gl.createFramebuffer();
  if (!texture || !framebuffer) {
    return null;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, framebuffer };
}
