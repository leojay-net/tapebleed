import { DownloadIcon, SpinnerIcon } from '../assets/icons';
import './ExportButton.css';

export interface ExportButtonProps {
  onExport: () => void;
  disabled?: boolean;
  isExporting?: boolean;
  progress?: number;
}

export function ExportButton({
  onExport,
  disabled = false,
  isExporting = false,
  progress = 0,
}: ExportButtonProps) {
  return (
    <button
      onClick={onExport}
      disabled={disabled || isExporting}
      className="export-button"
      aria-label={isExporting ? `Exporting: ${progress.toFixed(0)}%` : 'Export video'}
      aria-busy={isExporting}
    >
      {isExporting ? (
        <>
          <SpinnerIcon className="export-button-spinner" aria-hidden="true" />
          <span className="export-button-text">Exporting...</span>
          <span className="export-button-progress">{progress.toFixed(0)}%</span>
        </>
      ) : (
        <>
          <DownloadIcon className="export-button-icon" aria-hidden="true" />
          <span className="export-button-text">Export</span>
        </>
      )}
    </button>
  );
}
