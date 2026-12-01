import { TapeParameters, PRESET_MINT_CONDITION, PRESET_WELL_LOVED, PRESET_CURSED_TAPE } from '../core/parameters';
import { AdjustIcon } from '../assets/icons';
import './ParameterControls.css';

interface PresetSelectorProps {
  onPresetSelect: (preset: TapeParameters) => void;
  disabled?: boolean;
}

export function PresetSelector({ onPresetSelect, disabled = false }: PresetSelectorProps) {
  return (
    <div className="preset-selector">
      <h2 className="preset-selector-label">
        <AdjustIcon className="preset-selector-icon" aria-hidden="true" />
        Presets
      </h2>
      <div className="preset-buttons">
        <button
          onClick={() => onPresetSelect(PRESET_MINT_CONDITION)}
          disabled={disabled}
          className="preset-button"
        >
          Mint Condition
        </button>
        <button
          onClick={() => onPresetSelect(PRESET_WELL_LOVED)}
          disabled={disabled}
          className="preset-button"
        >
          Well Loved
        </button>
        <button
          onClick={() => onPresetSelect(PRESET_CURSED_TAPE)}
          disabled={disabled}
          className="preset-button"
        >
          Cursed Tape
        </button>
      </div>
    </div>
  );
}
