import { useRef } from 'react';
import { UploadIcon } from '../assets/icons';
import './VideoUpload.css';

interface VideoUploadProps {
  onVideoSelect: (file: File) => void;
  disabled?: boolean;
}

export function VideoUpload({ onVideoSelect, disabled = false }: VideoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onVideoSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) {
      return;
    }
    const file = event.dataTransfer.files[0];
    if (file) {
      onVideoSelect(file);
    }
  };

  return (
    <div className="video-upload" onDragOver={handleDragOver} onDrop={handleDrop}>
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        onChange={handleChange}
        disabled={disabled}
        className="visually-hidden"
        id="video-upload-input"
        aria-label="Choose a video file"
        tabIndex={-1}
      />
      <button
        onClick={handleClick}
        disabled={disabled}
        className="video-upload-button"
      >
        <UploadIcon className="video-upload-icon" aria-hidden="true" />
        <span className="video-upload-text">Drop a video clip</span>
        <span className="video-upload-hint">or click to browse</span>
      </button>
    </div>
  );
}
