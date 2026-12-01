export interface FramePipeline {
  renderFrame(timeMs: number): void;
  dispose(): void;
}
