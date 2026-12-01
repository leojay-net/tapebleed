import './ModeSwitch.css';

export type ProcessingMode = 'restore' | 'age';

interface ModeSwitchProps {
  mode: ProcessingMode;
  onModeChange: (mode: ProcessingMode) => void;
  disabled?: boolean;
}

const MODE_OPTIONS: ReadonlyArray<{ mode: ProcessingMode; label: string }> = [
  { mode: 'restore', label: 'Restore' },
  { mode: 'age', label: 'Age' },
];

export function ModeSwitch({ mode, onModeChange, disabled = false }: ModeSwitchProps) {
  return (
    <div className="mode-switch" role="group" aria-label="Processing mode">
      {MODE_OPTIONS.map((option) => (
        <button
          key={option.mode}
          type="button"
          className="mode-switch-button"
          aria-pressed={mode === option.mode}
          disabled={disabled}
          onClick={() => onModeChange(option.mode)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
