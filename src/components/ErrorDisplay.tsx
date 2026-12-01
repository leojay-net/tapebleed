import { ErrorIcon } from '../assets/icons';
import './ErrorDisplay.css';

interface ErrorDisplayProps {
  title: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorDisplay({ title, message, onRetry }: ErrorDisplayProps) {
  return (
    <div className="error-display" role="alert" aria-live="assertive">
      <ErrorIcon className="error-display-icon" aria-hidden="true" />
      <h2 className="error-display-title">{title}</h2>
      <p className="error-display-message">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="error-display-retry">
          Try again
        </button>
      )}
    </div>
  );
}
