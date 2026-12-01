import { useState, useRef, useEffect, useCallback } from 'react';
import { TapeParameters, PRESET_MINT_CONDITION } from '../core/parameters';
import { validateParameters } from '../core/validation';
import { TapePipeline } from '../rendering/TapePipeline';
import { AudioChain } from '../audio/AudioChain';
import { ExportSystem, ExportProgress } from '../export/ExportSystem';
import { VideoUpload } from './VideoUpload';
import { VideoPreview } from './VideoPreview';
import { ErrorDisplay } from './ErrorDisplay';
import { PresetSelector } from './ParameterControls';
import { MoodInput, MoodState } from './MoodInput';
import { ManualControls } from './ManualControls';
import { ExportButton } from './ExportButton';
import logoUrl from '../assets/logo.svg';
import './TapebleedUI.css';

type UIState =
  | { type: 'empty' }
  | { type: 'loaded'; videoElement: HTMLVideoElement }
  | { type: 'playing'; videoElement: HTMLVideoElement }
  | { type: 'exporting'; videoElement: HTMLVideoElement; progress: number }
  | { type: 'error'; message: string; details?: string };

export function TapebleedUI() {
  const [uiState, setUIState] = useState<UIState>({ type: 'empty' });
  const [moodState, setMoodState] = useState<MoodState>({ type: 'idle' });
  const [parameters, setParameters] = useState<TapeParameters>(PRESET_MINT_CONDITION);
  const [moodAvailable, setMoodAvailable] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pipelineRef = useRef<TapePipeline | null>(null);
  const audioChainRef = useRef<AudioChain | null>(null);
  const exportSystemRef = useRef<ExportSystem | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Render loop
  const renderFrame = useCallback((time: number) => {
    if (pipelineRef.current && (uiState.type === 'playing' || uiState.type === 'exporting')) {
      const videoElement = uiState.videoElement;
      if (!videoElement.paused && !videoElement.ended) {
        pipelineRef.current.renderFrame(time);
      }
    }
    if (uiState.type === 'playing' || uiState.type === 'exporting') {
      animationFrameRef.current = requestAnimationFrame(renderFrame);
    }
  }, [uiState]);

  // Start render loop when playing
  useEffect(() => {
    if (uiState.type === 'playing' || uiState.type === 'exporting') {
      animationFrameRef.current = requestAnimationFrame(renderFrame);
    }
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [uiState.type, renderFrame]);

  // Video upload handler
  const handleVideoUpload = useCallback(async (file: File) => {
    try {
      const videoUrl = URL.createObjectURL(file);
      const videoElement = document.createElement('video');
      videoElement.src = videoUrl;
      videoElement.loop = true;
      videoElement.muted = false;

      await new Promise<void>((resolve, reject) => {
        videoElement.onloadedmetadata = () => resolve();
        videoElement.onerror = () => reject(new Error('The file could not be read as a video.'));
      });

      if (!canvasRef.current) {
        throw new Error('Canvas ref not available');
      }

      // Initialize TapePipeline
      const pipelineResult = TapePipeline.create(canvasRef.current, videoElement);
      if (!pipelineResult.success) {
        setUIState({
          type: 'error',
          message: 'Pipeline initialization failed',
          details: pipelineResult.error.type,
        });
        return;
      }

      pipelineRef.current = pipelineResult.value;
      pipelineRef.current.updateParameters(parameters);

      // Initialize AudioChain
      audioChainRef.current = AudioChain.create(videoElement);
      audioChainRef.current.updateParameters(parameters);

      await videoElement.play();
      setUIState({ type: 'playing', videoElement });
    } catch (error) {
      setUIState({
        type: 'error',
        message: 'Failed to load video',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  }, [parameters]);

  // Preset selection handler
  const handlePresetSelect = useCallback((preset: TapeParameters) => {
    setParameters(preset);
    if (pipelineRef.current) {
      pipelineRef.current.updateParameters(preset);
    }
    if (audioChainRef.current) {
      audioChainRef.current.updateParameters(preset);
    }
  }, []);

  // Manual parameter change handler
  const handleParameterChange = useCallback((newParameters: TapeParameters) => {
    setParameters(newParameters);
    if (pipelineRef.current) {
      pipelineRef.current.updateParameters(newParameters);
    }
    if (audioChainRef.current) {
      audioChainRef.current.updateParameters(newParameters);
    }
  }, []);

  // Mood submission handler
  const handleMoodSubmit = useCallback(async (mood: string) => {
    setMoodState({ type: 'loading' });

    try {
      const response = await fetch('/api/mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (response.status === 503) {
          setMoodAvailable(false);
          setMoodState({ type: 'idle' });
          return;
        }

        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const validation = validateParameters(await response.json());
      if (!validation.success) {
        throw new Error('The mood service returned settings outside the allowed ranges');
      }
      const newParameters = validation.data;
      setParameters(newParameters);
      
      if (pipelineRef.current) {
        pipelineRef.current.updateParameters(newParameters);
      }
      if (audioChainRef.current) {
        audioChainRef.current.updateParameters(newParameters);
      }

      setMoodState({ type: 'success' });
      
      // Reset to idle after 2 seconds
      setTimeout(() => {
        setMoodState({ type: 'idle' });
      }, 2000);
    } catch (error) {
      setMoodState({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to process mood',
      });
    }
  }, []);

  // Export handler
  const handleExport = useCallback(async () => {
    if (!canvasRef.current || !audioChainRef.current || uiState.type !== 'playing') {
      return;
    }

    const videoElement = uiState.videoElement;

    // Detect supported format
    const format = ExportSystem.detectSupportedFormat();
    if (!format) {
      setUIState({
        type: 'error',
        message: 'Export not supported',
        details: 'MediaRecorder is not available in this browser',
      });
      return;
    }

    try {
      // Capture streams
      const canvasStream = canvasRef.current.captureStream(60);
      const audioStream = audioChainRef.current.getOutputStream();

      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      exportSystemRef.current = exportSystem;

      const playbackFinished = new Promise<void>((resolve) => {
        videoElement.addEventListener('ended', () => resolve(), { once: true });
      });
      videoElement.loop = false;

      const startError = exportSystem.startRecording((progress: ExportProgress) => {
        setUIState({
          type: 'exporting',
          videoElement,
          progress: progress.percentage,
        });
      });

      if (startError) {
        videoElement.loop = true;
        setUIState({
          type: 'error',
          message: 'Export failed',
          details: startError.message,
        });
        return;
      }

      setUIState({ type: 'exporting', videoElement, progress: 0 });

      await playbackFinished;

      const blob = await exportSystem.stopRecording();
      exportSystem.downloadBlob(blob);

      videoElement.loop = true;
      videoElement.currentTime = 0;
      await videoElement.play();
      setUIState({ type: 'playing', videoElement });
    } catch (error) {
      setUIState({
        type: 'error',
        message: 'Export failed',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  }, [uiState]);

  // Error retry handler
  const handleRetry = useCallback(() => {
    setUIState({ type: 'empty' });
    setMoodState({ type: 'idle' });
  }, []);

  const isPreviewActive = uiState.type === 'playing' || uiState.type === 'exporting' || uiState.type === 'loaded';

  return (
    <div className="app-container">
      <header className="app-header">
        <img className="app-logo" src={logoUrl} alt="" width={40} height={40} />
        <div className="app-brand">
          <h1 className="app-title">TAPEBLEED</h1>
          <p className="app-subtitle">VHS Tape Resurrection</p>
        </div>
      </header>

      <main className={isPreviewActive ? 'app-layout' : 'app-layout app-layout-centered'}>
        <div className="video-preview-area">
          {uiState.type === 'empty' && (
            <div className="empty-state">
              <p className="empty-state-lead">
                Drop in a clip, describe a mood, and watch it turn into a worn-out VHS tape. Everything runs in your browser; your video never leaves your device.
              </p>
              <VideoUpload onVideoSelect={handleVideoUpload} />
            </div>
          )}
          {uiState.type === 'error' && (
            <ErrorDisplay
              title={uiState.message}
              message={uiState.details || 'An unexpected error occurred'}
              onRetry={handleRetry}
            />
          )}
          <VideoPreview canvasRef={canvasRef} isActive={isPreviewActive} />
        </div>

        {(uiState.type === 'playing' || uiState.type === 'exporting') && (
          <>
            <div className="controls-header-area">
              <PresetSelector
                onPresetSelect={handlePresetSelect}
                disabled={uiState.type === 'exporting'}
              />
              <MoodInput
                onMoodSubmit={handleMoodSubmit}
                moodState={moodState}
                disabled={uiState.type === 'exporting'}
                available={moodAvailable}
              />
              <ExportButton
                onExport={handleExport}
                disabled={uiState.type !== 'playing'}
                isExporting={uiState.type === 'exporting'}
                progress={uiState.type === 'exporting' ? uiState.progress : 0}
              />
            </div>

            <div className="controls-body-area">
              <ManualControls
                parameters={parameters}
                onChange={handleParameterChange}
                disabled={uiState.type === 'exporting'}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
