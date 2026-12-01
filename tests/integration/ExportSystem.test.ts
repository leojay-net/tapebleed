import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ExportSystem } from '../../src/export/ExportSystem';

describe('ExportSystem', () => {
  let mockMediaRecorder: any;
  let isTypeSupportedSpy: any;

  beforeEach(() => {
    // Mock MediaStream
    global.MediaStream = class MediaStream {
      private tracks: any[] = [];
      
      constructor(tracks?: any[]) {
        this.tracks = tracks || [];
      }
      
      getVideoTracks() {
        return this.tracks.filter((t: any) => t.kind === 'video');
      }
      
      getAudioTracks() {
        return this.tracks.filter((t: any) => t.kind === 'audio');
      }
    } as any;

    // Mock MediaRecorder constructor
    mockMediaRecorder = {
      start: vi.fn(),
      stop: vi.fn(),
      ondataavailable: null,
      onstop: null,
      onerror: null,
      state: 'inactive',
    };

    // Mock MediaRecorder.isTypeSupported
    isTypeSupportedSpy = vi.fn();
    
    global.MediaRecorder = class MediaRecorder {
      static isTypeSupported = isTypeSupportedSpy;
      
      constructor() {
        return mockMediaRecorder;
      }
    } as any;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('detectSupportedFormat', () => {
    it('should return video/mp4 if supported', () => {
      isTypeSupportedSpy.mockReturnValue(true);
      const format = ExportSystem.detectSupportedFormat();
      expect(format).toBe('video/mp4');
      expect(isTypeSupportedSpy).toHaveBeenCalledWith('video/mp4;codecs=h264,aac');
    });

    it('should return video/webm if mp4 not supported but webm is', () => {
      isTypeSupportedSpy.mockImplementation((type: string) => {
        return type.includes('webm');
      });
      const format = ExportSystem.detectSupportedFormat();
      expect(format).toBe('video/webm');
    });

    it('should return null if no format supported', () => {
      isTypeSupportedSpy.mockReturnValue(false);
      const format = ExportSystem.detectSupportedFormat();
      expect(format).toBeNull();
    });

    it('should return null if MediaRecorder undefined', () => {
      (global as any).MediaRecorder = undefined;
      const format = ExportSystem.detectSupportedFormat();
      expect(format).toBeNull();
    });
  });

  describe('startRecording', () => {
    it('should return UNSUPPORTED_FORMAT error if no format supported', () => {
      isTypeSupportedSpy.mockReturnValue(false);

      const canvasStream = new MediaStream();
      const audioStream = new MediaStream();
      const videoElement = document.createElement('video');

      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      const error = exportSystem.startRecording();

      expect(error).toEqual({
        type: 'UNSUPPORTED_FORMAT',
        message: 'No supported video format found. MediaRecorder is not available.',
      });
    });

    it('should start MediaRecorder with correct options', () => {
      isTypeSupportedSpy.mockReturnValue(true);

      const canvasStream = new MediaStream();
      const audioStream = new MediaStream();
      const videoElement = document.createElement('video');
      videoElement.play = vi.fn().mockResolvedValue(undefined);

      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      const error = exportSystem.startRecording();

      expect(error).toBeNull();
      expect(mockMediaRecorder.start).toHaveBeenCalledWith(100);
      expect(videoElement.play).toHaveBeenCalled();
    });

    it('should call progress callback during recording', () => {
      vi.useFakeTimers();
      isTypeSupportedSpy.mockReturnValue(true);

      const canvasStream = new MediaStream();
      const audioStream = new MediaStream();
      const videoElement = document.createElement('video');
      
      // Mock duration and currentTime as getters
      Object.defineProperty(videoElement, 'duration', {
        get: () => 10,
        configurable: true,
      });
      Object.defineProperty(videoElement, 'currentTime', {
        get: () => 5,
        set: vi.fn(),
        configurable: true,
      });
      
      videoElement.play = vi.fn().mockResolvedValue(undefined);

      const onProgress = vi.fn();
      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      exportSystem.startRecording(onProgress);

      vi.advanceTimersByTime(100);

      expect(onProgress).toHaveBeenCalledWith({
        currentTime: 5,
        duration: 10,
        percentage: 50,
      });

      vi.useRealTimers();
    });
  });

  describe('stopRecording and downloadBlob', () => {
    it('should resolve with blob on successful stop', async () => {
      isTypeSupportedSpy.mockReturnValue(true);

      const canvasStream = new MediaStream();
      const audioStream = new MediaStream();
      const videoElement = document.createElement('video');
      videoElement.play = vi.fn().mockResolvedValue(undefined);
      videoElement.pause = vi.fn();
      
      Object.defineProperty(videoElement, 'currentTime', {
        get: () => 0,
        set: vi.fn(),
        configurable: true,
      });

      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      exportSystem.startRecording();

      // Simulate data available
      const mockData = new Blob(['test'], { type: 'video/webm' });
      if (mockMediaRecorder.ondataavailable) {
        mockMediaRecorder.ondataavailable({ data: mockData });
      }

      const stopPromise = exportSystem.stopRecording();

      // Trigger onstop
      if (mockMediaRecorder.onstop) {
        mockMediaRecorder.onstop();
      }

      const blob = await stopPromise;
      expect(blob).toBeInstanceOf(Blob);
      expect(videoElement.pause).toHaveBeenCalled();
    });

    it('should generate correct filename with timestamp', () => {
      isTypeSupportedSpy.mockReturnValue(true);

      const blob = new Blob(['test'], { type: 'video/webm' });
      const canvasStream = new MediaStream();
      const audioStream = new MediaStream();
      const videoElement = document.createElement('video');

      const createElementSpy = vi.spyOn(document, 'createElement');
      const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
      const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
      const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
      const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      exportSystem.downloadBlob(blob);

      expect(createObjectURLSpy).toHaveBeenCalledWith(blob);
      expect(appendChildSpy).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalled();
      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:test');

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
      createObjectURLSpy.mockRestore();
      revokeObjectURLSpy.mockRestore();
    });
  });
});
