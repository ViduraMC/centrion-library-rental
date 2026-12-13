interface StatusMessageProps {
  error?: string;
  isLoading?: boolean;
}

/** Shows an error or a loading text, or nothing. */
export const StatusMessage = ({ error, isLoading }: StatusMessageProps) => {
  if (error) {
    return (
      <p role="alert" className="message message-error">
        {error}
      </p>
    );
  }
  return isLoading ? <p role="status">Loading…</p> : null;
};
