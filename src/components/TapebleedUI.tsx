import { useState, useRef, useEffect, useCallback } from 'react';
import { TapeParameters, PRESET_MINT_CONDITION } from '../core/parameters';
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
    if (pipelineRef.current && uiState.type === 'playing') {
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
        videoElement.onerror = () => reject(new Error('Failed to load video'));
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

      // Start playing
      videoElement.play();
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
          setMoodState({
            type: 'error',
            message: 'Mood feature unavailable (API not configured)',
          });
          return;
        }

        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const newParameters = await response.json();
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

      // Create export system
      const exportSystem = new ExportSystem(canvasStream, audioStream, videoElement);
      exportSystemRef.current = exportSystem;

      // Start recording
      const startError = exportSystem.startRecording((progress: ExportProgress) => {
        setUIState({
          type: 'exporting',
          videoElement,
          progress: progress.percentage,
        });
      });

      if (startError) {
        setUIState({
          type: 'error',
          message: 'Export failed',
          details: startError.message,
        });
        return;
      }

      setUIState({ type: 'exporting', videoElement, progress: 0 });

      // Wait for video to finish
      await new Promise<void>((resolve) => {
        videoElement.onended = () => resolve();
      });

      // Stop recording
      const blob = await exportSystem.stopRecording();
      exportSystem.downloadBlob(blob);

      // Reset to playing state
      videoElement.currentTime = 0;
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

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">TAPEBLEED</h1>
        <p className="app-subtitle">VHS Tape Resurrection</p>
      </header>

      <div className="app-layout">
        <div className="video-preview-area">
          {uiState.type === 'empty' && (
            <VideoUpload onVideoSelect={handleVideoUpload} />
          )}
          {uiState.type === 'error' && (
            <ErrorDisplay
              title={uiState.message}
              message={uiState.details || 'An unexpected error occurred'}
              onRetry={handleRetry}
            />
          )}
          {(uiState.type === 'playing' || uiState.type === 'exporting' || uiState.type === 'loaded') && (
            <VideoPreview canvasRef={canvasRef} />
          )}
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
      </div>
    </div>
  );
}
