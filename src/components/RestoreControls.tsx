import {
  RestoreSettings,
  DEFAULT_RESTORE_SETTINGS,
  UNIT_RANGE_MIN,
  UNIT_RANGE_MAX,
  CROP_BOTTOM_LINES_MIN,
  CROP_BOTTOM_LINES_MAX,
  CHROMA_SHIFT_MIN,
  CHROMA_SHIFT_MAX,
} from '../restore/restoreSettings';
import { Slider } from './ManualControls';
import './ManualControls.css';

interface RestoreControlsProps {
  settings: RestoreSettings;
  onChange: (settings: RestoreSettings) => void;
  disabled?: boolean;
}

const UNIT_STEP = 0.01;
const WHOLE_STEP = 1;
const SHIFT_STEP = 0.5;

export function RestoreControls({ settings, onChange, disabled = false }: RestoreControlsProps) {
  const update = <K extends keyof RestoreSettings>(key: K, value: RestoreSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="manual-controls">
      <h2 className="manual-controls-title">Restoration</h2>

      <section className="control-section">
        <h3 className="control-section-title">Colour and signal</h3>
        <Slider
          label="Colour correction"
          value={settings.colorCorrection}
          min={UNIT_RANGE_MIN}
          max={UNIT_RANGE_MAX}
          step={UNIT_STEP}
          onChange={(value) => update('colorCorrection', value)}
          disabled={disabled}
        />
        <Slider
          label="Colour alignment"
          value={settings.chromaShiftTexels}
          min={CHROMA_SHIFT_MIN}
          max={CHROMA_SHIFT_MAX}
          step={SHIFT_STEP}
          onChange={(value) => update('chromaShiftTexels', value)}
          disabled={disabled}
          unit="px"
        />
        <Slider
          label="Dropout repair"
          value={settings.dropoutRepair}
          min={UNIT_RANGE_MIN}
          max={UNIT_RANGE_MAX}
          step={UNIT_STEP}
          onChange={(value) => update('dropoutRepair', value)}
          disabled={disabled}
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Picture</h3>
        <Slider
          label="Noise reduction"
          value={settings.noiseReduction}
          min={UNIT_RANGE_MIN}
          max={UNIT_RANGE_MAX}
          step={UNIT_STEP}
          onChange={(value) => update('noiseReduction', value)}
          disabled={disabled}
        />
        <Slider
          label="Sharpness"
          value={settings.sharpness}
          min={UNIT_RANGE_MIN}
          max={UNIT_RANGE_MAX}
          step={UNIT_STEP}
          onChange={(value) => update('sharpness', value)}
          disabled={disabled}
        />
        <Slider
          label="Hide bottom noise band"
          value={settings.cropBottomLines}
          min={CROP_BOTTOM_LINES_MIN}
          max={CROP_BOTTOM_LINES_MAX}
          step={WHOLE_STEP}
          onChange={(value) => update('cropBottomLines', value)}
          disabled={disabled}
          unit="lines"
        />
      </section>

      <section className="control-section">
        <h3 className="control-section-title">Compare</h3>
        <Slider
          label="Compare with original"
          value={settings.comparePosition}
          min={UNIT_RANGE_MIN}
          max={UNIT_RANGE_MAX}
          step={UNIT_STEP}
          onChange={(value) => update('comparePosition', value)}
          disabled={disabled}
        />
      </section>

      <button
        type="button"
        className="preset-button"
        disabled={disabled}
        onClick={() => onChange(DEFAULT_RESTORE_SETTINGS)}
      >
        Reset to automatic
      </button>
    </div>
  );
}
