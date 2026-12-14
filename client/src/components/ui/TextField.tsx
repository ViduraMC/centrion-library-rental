import { useId, useState, type InputHTMLAttributes } from 'react';
import type { Field } from '../../hooks/useForm';
import { FieldMessage } from './FieldMessage';
import { Icon } from './Icon';

interface TextFieldProps extends Field<string> {
  label: string;
  /** Shown below the field until there is a problem to show instead. */
  hint?: string;
  /** Turns the field into a text area with this many rows. */
  rows?: number;
  /** Fixed text in front of the value, such as a currency. */
  prefix?: string;
  type?: 'text' | 'email' | 'tel' | 'password';
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
}

/** A labelled text input. Its hint and its error are read out by screen readers. */
export const TextField = (props: TextFieldProps) => {
  const {
    label,
    hint,
    rows,
    prefix,
    error,
    type = 'text',
    onChange,
    autoComplete = 'off',
    ...rest
  } = props;
  const id = useId();
  const [isRevealed, setIsRevealed] = useState(false);
  const isPassword = type === 'password';

  const control = {
    ...rest,
    id,
    autoComplete,
    spellCheck: type === 'text' ? undefined : false,
    'aria-required': true,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? `${id}-message` : undefined,
  };

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="input">
        {prefix && <span className="input-prefix">{prefix}</span>}
        {rows ? (
          <textarea {...control} rows={rows} onChange={(event) => onChange(event.target.value)} />
        ) : (
          <input
            {...control}
            type={isPassword && isRevealed ? 'text' : type}
            onChange={(event) => onChange(event.target.value)}
          />
        )}
        {isPassword && (
          <button
            type="button"
            className="icon-button"
            aria-label={`Show ${label.toLowerCase()}`}
            aria-pressed={isRevealed}
            onClick={() => setIsRevealed(!isRevealed)}
          >
            <Icon name={isRevealed ? 'eyeOff' : 'eye'} />
          </button>
        )}
      </div>
      <FieldMessage id={`${id}-message`} hint={hint} error={error} />
    </div>
  );
};
