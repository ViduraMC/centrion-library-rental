interface FieldMessageProps {
  id: string;
  hint?: string;
  error?: string;
}

/**
 * The line below a field: its hint, or the problem with its value. The line is always there,
 * because a button that moves when an error appears is easy to miss.
 */
export const FieldMessage = ({ id, hint, error }: FieldMessageProps) => (
  <p id={id} className={`field-message ${error ? 'field-error' : 'field-hint'}`}>
    {error ?? hint}
  </p>
);
