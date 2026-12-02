import type { CSSProperties, RefObject } from 'react';
import './VideoPreview.css';

interface VideoPreviewProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isActive: boolean;
  aspectRatio: number;
  compareSplit: number;
}

const COMPARE_LABEL_VISIBLE_MINIMUM = 0.12;
const COMPARE_LABEL_VISIBLE_MAXIMUM = 0.88;

export function VideoPreview({ canvasRef, isActive, aspectRatio, compareSplit }: VideoPreviewProps) {
  const containerStyle = { '--preview-aspect-ratio': String(aspectRatio) } as CSSProperties;
  const isComparing = compareSplit > 0;
  const showsOriginalLabel = isComparing && compareSplit > COMPARE_LABEL_VISIBLE_MINIMUM;
  const showsRestoredLabel = isComparing && compareSplit < COMPARE_LABEL_VISIBLE_MAXIMUM;

  return (
    <div className="video-preview-container" style={containerStyle} hidden={!isActive}>
      <canvas
        ref={canvasRef}
        className="video-preview-canvas"
        aria-label="Video preview"
      />
      {showsOriginalLabel && <span className="compare-label compare-label-original">Original</span>}
      {showsRestoredLabel && <span className="compare-label compare-label-restored">Restored</span>}
    </div>
  );
}
