export type ExportFormat = 'video/mp4' | 'video/webm' | null;

export interface ExportProgress {
  currentTime: number;
  duration: number;
  percentage: number;
}

export type ExportError =
  | { type: 'UNSUPPORTED_FORMAT'; message: string }
  | { type: 'RECORDING_FAILED'; message: string; cause?: unknown };

const VIDEO_BITS_PER_SECOND = 5_000_000;
const AUDIO_BITS_PER_SECOND = 128_000;
const RECORDER_TIMESLICE_MILLISECONDS = 100;
const PROGRESS_INTERVAL_MILLISECONDS = 100;
const PERCENT = 100;

export class ExportSystem {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private progressInterval: number | null = null;
  private onProgressCallback: ((progress: ExportProgress) => void) | null = null;

  constructor(
    private readonly canvasStream: MediaStream,
    private readonly audioStream: MediaStream,
    private readonly videoElement: HTMLVideoElement
  ) {}

  static detectSupportedFormat(): ExportFormat {
    if (typeof MediaRecorder === 'undefined') {
      return null;
    }

    if (MediaRecorder.isTypeSupported('video/mp4;codecs=h264,aac')) {
      return 'video/mp4';
    }

    if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
      return 'video/webm';
    }

    if (MediaRecorder.isTypeSupported('video/webm')) {
      return 'video/webm';
    }

    return null;
  }

  startRecording(
    onProgress?: (progress: ExportProgress) => void
  ): ExportError | null {
    const format = ExportSystem.detectSupportedFormat();

    if (format === null) {
      return {
        type: 'UNSUPPORTED_FORMAT',
        message: 'No supported video format found. MediaRecorder is not available.',
      };
    }

    try {
      const combinedStream = new MediaStream([
        ...this.canvasStream.getVideoTracks(),
        ...this.audioStream.getAudioTracks(),
      ]);

      const options: MediaRecorderOptions = {
        mimeType: format,
        videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      };

      this.mediaRecorder = new MediaRecorder(combinedStream, options);
      this.chunks = [];
      this.onProgressCallback = onProgress || null;

      this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.start(RECORDER_TIMESLICE_MILLISECONDS);

      this.videoElement.currentTime = 0;
      this.videoElement.play().catch((err) => {
        console.error('Failed to play video during export:', err);
      });

      this.progressInterval = window.setInterval(() => {
        if (this.onProgressCallback && this.videoElement.duration > 0) {
          const progress: ExportProgress = {
            currentTime: this.videoElement.currentTime,
            duration: this.videoElement.duration,
            percentage: (this.videoElement.currentTime / this.videoElement.duration) * PERCENT,
          };
          this.onProgressCallback(progress);
        }
      }, PROGRESS_INTERVAL_MILLISECONDS);

      return null;
    } catch (error) {
      return {
        type: 'RECORDING_FAILED',
        message: 'Failed to start MediaRecorder',
        cause: error,
      };
    }
  }

  stopRecording(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('MediaRecorder not initialized'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const format = ExportSystem.detectSupportedFormat();
        const mimeType = format || 'video/webm';
        const blob = new Blob(this.chunks, { type: mimeType });

        this.videoElement.pause();

        if (this.progressInterval !== null) {
          window.clearInterval(this.progressInterval);
          this.progressInterval = null;
        }

        resolve(blob);
      };

      this.mediaRecorder.onerror = () => {
        reject(new Error('MediaRecorder error during recording'));
      };

      this.mediaRecorder.stop();
    });
  }

  downloadBlob(blob: Blob): void {
    const format = ExportSystem.detectSupportedFormat();
    const extension = format === 'video/mp4' ? 'mp4' : 'webm';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `tapebleed-${timestamp}.${extension}`;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.style.display = 'none';
    anchor.href = url;
    anchor.download = filename;

    document.body.appendChild(anchor);
    anchor.click();

    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }
}
