import { useState } from 'react';
import { SpinnerIcon, ErrorIcon } from '../assets/icons';
import './MoodInput.css';

export type MoodState =
  | { type: 'idle' }
  | { type: 'loading' }
  | { type: 'success' }
  | { type: 'error'; message: string };

interface MoodInputProps {
  onMoodSubmit: (mood: string) => void;
  moodState: MoodState;
  disabled?: boolean;
  available?: boolean;
}

export function MoodInput({
  onMoodSubmit,
  moodState,
  disabled = false,
  available = true,
}: MoodInputProps) {
  const [mood, setMood] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (mood.trim() && moodState.type !== 'loading') {
      onMoodSubmit(mood.trim());
    }
  };

  const isLoading = moodState.type === 'loading';
  const isDisabled = disabled || !available || isLoading;

  return (
    <div className="mood-input">
      <h2 className="mood-input-label">Describe a mood</h2>
      {!available && (
        <p className="mood-input-unavailable" role="status">
          Mood feature unavailable: the mood service is not configured. Presets and manual controls still work.
        </p>
      )}
      <form onSubmit={handleSubmit} className="mood-input-form">
        <input
          type="text"
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          placeholder="a 1993 home video found in a haunted house"
          disabled={isDisabled}
          className="mood-input-field"
          aria-label="Mood description"
        />
        <button
          type="submit"
          disabled={isDisabled || !mood.trim()}
          className="mood-input-submit"
          aria-label={isLoading ? 'Processing mood...' : 'Apply mood'}
        >
          {isLoading ? (
            <>
              <SpinnerIcon className="mood-input-spinner" aria-hidden="true" />
              <span>Processing...</span>
            </>
          ) : (
            'Apply'
          )}
        </button>
      </form>
      {moodState.type === 'error' && (
        <div className="mood-input-error" role="alert" aria-live="polite">
          <ErrorIcon className="mood-input-error-icon" aria-hidden="true" />
          <span>{moodState.message}</span>
        </div>
      )}
    </div>
  );
}
