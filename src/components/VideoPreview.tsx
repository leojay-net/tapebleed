import type { RefObject } from 'react';
import './VideoPreview.css';

interface VideoPreviewProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isActive: boolean;
}

export function VideoPreview({ canvasRef, isActive }: VideoPreviewProps) {
  return (
    <div className="video-preview-container" hidden={!isActive}>
      <canvas
        ref={canvasRef}
        className="video-preview-canvas"
        aria-label="Video preview with VHS tape effects"
      />
    </div>
  );
}
