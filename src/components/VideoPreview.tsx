import { forwardRef, RefObject } from 'react';
import './VideoPreview.css';

interface VideoPreviewProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

export const VideoPreview = forwardRef<HTMLDivElement, VideoPreviewProps>(
  ({ canvasRef }, ref) => {
    return (
      <div ref={ref} className="video-preview-container">
        <canvas
          ref={canvasRef as any}
          className="video-preview-canvas"
          aria-label="Video preview with VHS tape effects"
        />
      </div>
    );
  }
);

VideoPreview.displayName = 'VideoPreview';
