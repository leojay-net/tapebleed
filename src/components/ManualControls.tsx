import {
  TapeParameters,
  DATE_STAMP_TEXT_MAX_LENGTH,
  LUMA_GAIN_MIN,
  LUMA_GAIN_MAX,
  CHROMA_BANDWIDTH_MIN,
  CHROMA_BANDWIDTH_MAX,
  CHROMA_BLEED_MIN,
  CHROMA_BLEED_MAX,
  TRACKING_ERROR_MIN,
  TRACKING_ERROR_MAX,
  TRACKING_JITTER_MIN,
  TRACKING_JITTER_MAX,
  HEAD_SWITCHING_HEIGHT_MIN,
  HEAD_SWITCHING_HEIGHT_MAX,
  HEAD_SWITCHING_INTENSITY_MIN,
  HEAD_SWITCHING_INTENSITY_MAX,
  DROPOUT_FREQUENCY_MIN,
  DROPOUT_FREQUENCY_MAX,
  DROPOUT_SIZE_MIN,
  DROPOUT_SIZE_MAX,
  DROPOUT_COUNT_MIN,
  DROPOUT_COUNT_MAX,
  WOW_FREQUENCY_MIN,
  WOW_FREQUENCY_MAX,
  WOW_AMPLITUDE_MIN,
  WOW_AMPLITUDE_MAX,
  DATE_STAMP_POSITION_X_MIN,
  DATE_STAMP_POSITION_X_MAX,
  DATE_STAMP_POSITION_Y_MIN,
  DATE_STAMP_POSITION_Y_MAX,
  DATE_STAMP_OPACITY_MIN,
  DATE_STAMP_OPACITY_MAX,
  TAPE_HISS_GAIN_MIN,
  TAPE_HISS_GAIN_MAX,
  WOW_FLUTTER_DEPTH_MIN,
  WOW_FLUTTER_DEPTH_MAX,
  SATURATION_MIN,
  SATURATION_MAX,
  LOW_PASS_CUTOFF_MIN,
  LOW_PASS_CUTOFF_MAX,
} from '../core/parameters';
import './ManualControls.css';

interface ManualControlsProps {
  parameters: TapeParameters;
  onChange: (parameters: TapeParameters) => void;
  disabled?: boolean;
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  unit?: string;
}

export function Slider({ label, value, min, max, step, onChange, disabled, unit }: SliderProps) {
  return (
    <div className="slider-control">
      <label className="slider-label">
        <span className="slider-label-text">{label}</span>
        <span className="slider-label-value">
          {value.toFixed(step >= 1 ? 0 : 2)}
          {unit && ` ${unit}`}
        </span>
      </label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        disabled={disabled}
        className="slider-input"
        aria-label={label}
      />
    </div>
  );
}

export function ManualControls({ parameters, onChange, disabled = false }: ManualControlsProps) {
  const updateParameter = <K extends keyof TapeParameters>(
    key: K,
    value: TapeParameters[K]
  ) => {
    onChange({ ...parameters, [key]: value });
  };

  return (
    <div className="manual-controls">
      <h2 className="manual-controls-title">Manual Adjustments</h2>

      <section className="control-section">
        <h3 className="control-section-title">Luma & Chroma</h3>
        <Slider
          label="Luma Gain Reduction"
          value={parameters.lumaGainReduction}
          min={LUMA_GAIN_MIN}
          max={LUMA_GAIN_MAX}
          step={0.01}
          onChange={(v) => updateParameter('lumaGainReduction', v)}
          disabled={disabled}
        />
        <Slider
          label="Chroma Bandwidth"
          value={parameters.chromaBandwidthMHz}
          min={CHROMA_BANDWIDTH_MIN}
          max={CHROMA_BANDWIDTH_MAX}
          step={0.1}
          onChange={(v) => updateParameter('chromaBandwidthMHz', v)}
          disabled={disabled}
          unit="MHz"
        />
        <Slider
          label="Chroma Bleed Strength"
          value={parameters.chromaBleedStrength}
          min={CHROMA_BLEED_MIN}
          max={CHROMA_BLEED_MAX}
          step={0.01}
          onChange={(v) => updateParameter('chromaBleedStrength', v)}
          disabled={disabled}
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Tracking Error</h3>
        <Slider
          label="Tracking Error Strength"
          value={parameters.trackingErrorStrength}
          min={TRACKING_ERROR_MIN}
          max={TRACKING_ERROR_MAX}
          step={0.01}
          onChange={(v) => updateParameter('trackingErrorStrength', v)}
          disabled={disabled}
        />
        <Slider
          label="Tracking Jitter"
          value={parameters.trackingJitterHz}
          min={TRACKING_JITTER_MIN}
          max={TRACKING_JITTER_MAX}
          step={0.1}
          onChange={(v) => updateParameter('trackingJitterHz', v)}
          disabled={disabled}
          unit="Hz"
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Head Switching</h3>
        <Slider
          label="Noise Height"
          value={parameters.headSwitchingNoiseHeight}
          min={HEAD_SWITCHING_HEIGHT_MIN}
          max={HEAD_SWITCHING_HEIGHT_MAX}
          step={1}
          onChange={(v) => updateParameter('headSwitchingNoiseHeight', v)}
          disabled={disabled}
          unit="px"
        />
        <Slider
          label="Noise Intensity"
          value={parameters.headSwitchingNoiseIntensity}
          min={HEAD_SWITCHING_INTENSITY_MIN}
          max={HEAD_SWITCHING_INTENSITY_MAX}
          step={0.01}
          onChange={(v) => updateParameter('headSwitchingNoiseIntensity', v)}
          disabled={disabled}
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Dropout</h3>
        <Slider
          label="Dropout Frequency"
          value={parameters.dropoutFrequency}
          min={DROPOUT_FREQUENCY_MIN}
          max={DROPOUT_FREQUENCY_MAX}
          step={0.01}
          onChange={(v) => updateParameter('dropoutFrequency', v)}
          disabled={disabled}
        />
        <Slider
          label="Dropout Size"
          value={parameters.dropoutSizePx}
          min={DROPOUT_SIZE_MIN}
          max={DROPOUT_SIZE_MAX}
          step={1}
          onChange={(v) => updateParameter('dropoutSizePx', v)}
          disabled={disabled}
          unit="px"
        />
        <Slider
          label="Dropout Count"
          value={parameters.dropoutCount}
          min={DROPOUT_COUNT_MIN}
          max={DROPOUT_COUNT_MAX}
          step={1}
          onChange={(v) => updateParameter('dropoutCount', v)}
          disabled={disabled}
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Jitter (Wow)</h3>
        <Slider
          label="Wow Frequency"
          value={parameters.wowFrequencyHz}
          min={WOW_FREQUENCY_MIN}
          max={WOW_FREQUENCY_MAX}
          step={0.1}
          onChange={(v) => updateParameter('wowFrequencyHz', v)}
          disabled={disabled}
          unit="Hz"
        />
        <Slider
          label="Wow Amplitude"
          value={parameters.wowAmplitudePx}
          min={WOW_AMPLITUDE_MIN}
          max={WOW_AMPLITUDE_MAX}
          step={0.5}
          onChange={(v) => updateParameter('wowAmplitudePx', v)}
          disabled={disabled}
          unit="px"
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Date Stamp</h3>
        <div className="checkbox-control">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={parameters.dateStampEnabled}
              onChange={(e) => updateParameter('dateStampEnabled', e.target.checked)}
              disabled={disabled}
              className="checkbox-input"
            />
            <span>Show Date Stamp</span>
          </label>
        </div>
        <div className="text-control">
          <label className="text-label" htmlFor="date-stamp-text">Date Stamp Text</label>
          <input
            id="date-stamp-text"
            type="text"
            value={parameters.dateStampText}
            onChange={(event) => updateParameter('dateStampText', event.target.value.slice(0, DATE_STAMP_TEXT_MAX_LENGTH))}
            disabled={disabled}
            maxLength={DATE_STAMP_TEXT_MAX_LENGTH}
            className="text-input"
          />
        </div>
        <Slider
          label="Position X"
          value={parameters.dateStampPositionX}
          min={DATE_STAMP_POSITION_X_MIN}
          max={DATE_STAMP_POSITION_X_MAX}
          step={0.01}
          onChange={(v) => updateParameter('dateStampPositionX', v)}
          disabled={disabled}
        />
        <Slider
          label="Position Y"
          value={parameters.dateStampPositionY}
          min={DATE_STAMP_POSITION_Y_MIN}
          max={DATE_STAMP_POSITION_Y_MAX}
          step={0.01}
          onChange={(v) => updateParameter('dateStampPositionY', v)}
          disabled={disabled}
        />
        <Slider
          label="Opacity"
          value={parameters.dateStampOpacity}
          min={DATE_STAMP_OPACITY_MIN}
          max={DATE_STAMP_OPACITY_MAX}
          step={0.01}
          onChange={(v) => updateParameter('dateStampOpacity', v)}
          disabled={disabled}
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Audio</h3>
        <Slider
          label="Tape Hiss Gain"
          value={parameters.tapeHissGainDb}
          min={TAPE_HISS_GAIN_MIN}
          max={TAPE_HISS_GAIN_MAX}
          step={1}
          onChange={(v) => updateParameter('tapeHissGainDb', v)}
          disabled={disabled}
          unit="dB"
        />
        <Slider
          label="Wow/Flutter Depth"
          value={parameters.wowFlutterDepth}
          min={WOW_FLUTTER_DEPTH_MIN}
          max={WOW_FLUTTER_DEPTH_MAX}
          step={0.01}
          onChange={(v) => updateParameter('wowFlutterDepth', v)}
          disabled={disabled}
        />
        <Slider
          label="Saturation Amount"
          value={parameters.saturationAmount}
          min={SATURATION_MIN}
          max={SATURATION_MAX}
          step={0.01}
          onChange={(v) => updateParameter('saturationAmount', v)}
          disabled={disabled}
        />
        <Slider
          label="Low Pass Cutoff"
          value={parameters.lowPassCutoffHz}
          min={LOW_PASS_CUTOFF_MIN}
          max={LOW_PASS_CUTOFF_MAX}
          step={100}
          onChange={(v) => updateParameter('lowPassCutoffHz', v)}
          disabled={disabled}
          unit="Hz"
        />
      </section>
    </div>
  );
}
