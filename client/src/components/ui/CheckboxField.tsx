import { useId, type ReactNode } from 'react';
import type { Field } from '../../hooks/useForm';
import { FieldMessage } from './FieldMessage';

interface CheckboxFieldProps extends Field<boolean> {
  children: ReactNode;
}

export const CheckboxField = (props: CheckboxFieldProps) => {
  const { name, value, error, onChange, onBlur, children } = props;
  const errorId = useId();
  return (
    <div className="field">
      <label className="checkbox">
        <input
          type="checkbox"
          name={name}
          checked={value}
          aria-required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.checked)}
          onBlur={onBlur}
        />
        <span>{children}</span>
      </label>
      <FieldMessage id={errorId} error={error} />
    </div>
  );
};
