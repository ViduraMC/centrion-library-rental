interface StatusMessageProps {
  error?: string;
  isLoading?: boolean;
  onRetry?: () => void;
}

/** Shows an error or a loading indicator, or nothing. */
export const StatusMessage = ({ error, isLoading = false, onRetry }: StatusMessageProps) => {
  if (error) {
    return (
      <div role="alert" className="notice notice-error">
        <p>{error}</p>
        {onRetry && (
          <button type="button" className="button button-small" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    );
  }
  if (!isLoading) return null;
  return (
    <p role="status" className="loading">
      <span className="spinner" aria-hidden="true" /> Loading…
    </p>
  );
};
